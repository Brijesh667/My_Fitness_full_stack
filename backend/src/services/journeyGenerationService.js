import { env } from '../config/env.js';
import { Exercise } from '../models/Exercise.js';
import { DietPlan } from '../models/DietPlan.js';
import { Journey } from '../models/Journey.js';
import { WeeklyPlan } from '../models/WeeklyPlan.js';
import { normaliseSets } from '../models/subSchemas.js';
import { EQUIPMENT, JOURNEY_TO_DIET_GOAL, SLOT_WINDOWS } from '../models/enums.js';
import { DAY_KEYS } from '../utils/dates.js';
import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';
import { getLlmProvider } from '../llm/index.js';
import { parseJsonText } from '../llm/parse.js';
import { buildJourneyPrompt, DISCLAIMER, SYSTEM_PROMPT } from '../rag/prompts.js';
import { getVectorStore } from '../rag/store.js';
import { checkAllergens, checkDietPreference } from './safetyCheck.js';
import { consumeAssistantQuota, refundAssistantQuota } from './assistantQuotaService.js';
import { getCurrentJourney, serialiseJourney } from './journeyService.js';
import { validateJourneyInputs } from './journeySafety.js';
import { serialiseDiet } from './dietService.js';
import { journeyPlanResponseSchema } from '../validators/journeyPlan.js';

const TOPICS = {
  weight_loss: ['energy_balance', 'general'],
  weight_gain: ['energy_balance', 'general', 'protein'],
  gym: ['strength', 'protein', 'general', 'physical_activity'],
  maintain_fitness: ['general', 'physical_activity']
};

const INJURY_TOKENS = [
  ['lower back', 'lower_back'],
  ['back', 'lower_back'],
  ['knee', 'knee'],
  ['shoulder', 'shoulder'],
  ['wrist', 'wrist'],
  ['neck', 'neck'],
  ['hip', 'hip'],
  ['ankle', 'ankle']
];

function injuryTokens(values = []) {
  const text = values.join(' ').toLowerCase();
  return [...new Set(INJURY_TOKENS.filter(([needle]) => text.includes(needle)).map(([, token]) => token))];
}

function citationsFrom(chunks) {
  const seen = new Set();
  const citations = [];
  for (const chunk of chunks) {
    const chunkId = String(chunk.id ?? chunk._id ?? '');
    if (!chunkId || seen.has(chunkId)) continue;
    seen.add(chunkId);
    citations.push({ source: chunk.sourceName ?? 'knowledge base', chunkId });
  }
  return citations.slice(0, 5);
}

function dietItems(parsed) {
  return (parsed?.dietPlan?.days ?? []).flatMap((day) =>
    (day.slots ?? []).flatMap((slot) => slot.items ?? [])
  );
}

async function buildExercisePool(profile, inputs) {
  const equipment = inputs.equipment?.length
    ? inputs.equipment
    : profile.equipment?.length
      ? profile.equipment
      : EQUIPMENT;
  const injuries = injuryTokens([...(profile.injuries ?? []), ...(inputs.injuries ?? [])]);

  let pool = await Exercise.find({
    owner: null,
    equipment: { $in: equipment },
    ...(injuries.length ? { contraindications: { $nin: injuries } } : {})
  })
    .select('name targetMuscle equipment')
    .lean();

  if (pool.length === 0) {
    pool = await Exercise.find({ owner: null }).select('name targetMuscle equipment').lean();
  }

  return pool.slice(0, 200).map((exercise) => ({
    name: exercise.name,
    targetMuscle: exercise.targetMuscle,
    equipment: exercise.equipment ?? []
  }));
}

function postCheck(parsed, { profile, gender, inputs, pool }) {
  const blockers = [];
  const warnings = [];
  const allergies = [...(profile.allergies ?? []), ...(inputs.allergies ?? [])].filter(Boolean);
  const preference = profile.dietPreference ?? 'any';
  const items = dietItems(parsed);

  const allergenHits = checkAllergens(items, allergies);
  const dietHits = checkDietPreference(preference, items);

  if (allergenHits.length || dietHits.length) {
    blockers.push({
      code: 'SAFETY_CONFLICT',
      message: `Allergy/diet conflict: ${[
        ...allergenHits.map((hit) => `${hit.item} (${hit.matched})`),
        ...dietHits.map((hit) => `${hit.item} (${hit.matched})`)
      ].join(', ')}`
    });
  }

  const floor = (profile.gender ?? gender) === 'female' ? 1200 : 1500;
  if (parsed.dailyTargets.calories < floor) {
    blockers.push({
      code: 'CALORIE_FLOOR',
      message: `Calorie target ${floor} kcal se kam nahi ho sakta.`
    });
  }

  const weight = Number(profile.weightKg ?? inputs.currentWeightKg ?? 0);
  if (weight > 0) {
    const proteinPerKg = parsed.dailyTargets.proteinG / weight;
    if (proteinPerKg < 1.2 || proteinPerKg > 2.0) {
      warnings.push(
        `Protein ${proteinPerKg.toFixed(2)} g/kg hai; guideline range 1.2–2.0 g/kg hai.`
      );
    }
  }

  const poolNames = new Set(pool.map((exercise) => exercise.name.toLowerCase()));
  const unknown = (parsed.workoutPlan?.days ?? [])
    .flatMap((day) => day.exercises ?? [])
    .map((exercise) => exercise.name)
    .filter((name) => !poolNames.has(String(name).toLowerCase()));

  if (unknown.length) {
    blockers.push({
      code: 'EXERCISE_POOL',
      message: `Exercises not in the available pool: ${[...new Set(unknown)].join(', ')}`
    });
  }

  const workoutDays = (parsed.workoutPlan?.days ?? []).filter((day) => !day.isRest).length;
  if (workoutDays !== parsed.weeklyWorkoutDays) {
    warnings.push(
      `Workout days ${workoutDays} hain, target ${parsed.weeklyWorkoutDays} tha — schedule adjust kiya ja sakta hai.`
    );
  }

  return { ok: blockers.length === 0, blockers, warnings };
}

async function generateValidated({ provider, prompt, context, stats }) {
  let currentPrompt = prompt;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    stats.providerCalls += 1;
    const startedAt = Date.now();
    const raw = await provider.generate({ system: SYSTEM_PROMPT, user: currentPrompt });
    stats.providerLatencyMs += Date.now() - startedAt;

    const parsed = parseJsonText(raw);
    const result = journeyPlanResponseSchema.safeParse(parsed);

    if (!result.success) {
      stats.validationRetries += 1;
      if (attempt === 0) {
        const details = result.error.issues
          .slice(0, 6)
          .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
          .join('; ');
        currentPrompt = `${prompt}\n\nVALIDATION_ERRORS:\n${details}\nReturn corrected JSON only.`;
        continue;
      }
      throw new AppError(502, 'AI_INVALID_OUTPUT', 'The assistant could not produce a valid journey plan.');
    }

    const safety = postCheck(result.data, context);
    stats.safety = {
      blockers: safety.blockers.length,
      warnings: safety.warnings.length
    };

    if (!safety.ok) {
      stats.safetyRetries += 1;
      if (attempt === 0) {
        currentPrompt = `${prompt}\n\nSAFETY_REVIEW:\n${safety.blockers
          .map((item) => item.message)
          .join('\n')}\nReturn corrected JSON only.`;
        continue;
      }
      throw new AppError(
        502,
        'AI_SAFETY_BLOCKED',
        'The assistant could not produce a safe journey plan. Please try again.'
      );
    }

    return { parsed: result.data, safety };
  }

  throw new AppError(502, 'AI_INVALID_OUTPUT', 'The assistant could not produce a valid journey plan.');
}

async function savePlan(user, journey, parsed, citations, safety) {
  const names = [
    ...new Set(
      (parsed.workoutPlan?.days ?? [])
        .flatMap((day) => day.exercises ?? [])
        .map((exercise) => exercise.name.toLowerCase())
    )
  ];
  const library = await Exercise.find({ owner: null, nameLower: { $in: names } }).lean();
  const byName = new Map(library.map((exercise) => [exercise.nameLower, exercise]));

  const dietDays = DAY_KEYS.map((day) => {
    const source = parsed.dietPlan.days.find((entry) => entry.day === day);
    return {
      day,
      meals: [],
      slots: (source?.slots ?? []).map((slot) => ({
        type: slot.type,
        timeWindow: SLOT_WINDOWS[slot.type],
        ...(slot.notes ? { notes: slot.notes } : {}),
        items: slot.items
      }))
    };
  });

  const dietPlan = await DietPlan.findOneAndUpdate(
    { user: user._id },
    {
      $set: {
        name: `${journey.type.replace(/_/g, ' ')} plan`,
        goal: JOURNEY_TO_DIET_GOAL[journey.type] ?? 'maintain',
        journeyType: journey.type,
        dailyTargets: parsed.dailyTargets,
        mealSplit: parsed.mealSplit,
        days: dietDays,
        source: 'ai',
        citations
      }
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );

  const workoutDays = DAY_KEYS.map((day) => {
    const source = parsed.workoutPlan.days.find((entry) => entry.day === day);
    const groups = new Map();
    for (const exercise of source?.exercises ?? []) {
      const lib = byName.get(String(exercise.name).toLowerCase());
      if (!lib) continue;
      if (!groups.has(lib.targetMuscle)) {
        groups.set(lib.targetMuscle, { muscle: lib.targetMuscle, exercises: [] });
      }
      const group = groups.get(lib.targetMuscle);
      if (group.exercises.length >= 12) continue;
      group.exercises.push({
        sourceExerciseId: lib._id,
        name: lib.name,
        targetMuscle: lib.targetMuscle,
        description: lib.description,
        sets: normaliseSets(
          Array.from({ length: exercise.sets }, (_, index) => ({
            tag: index === exercise.sets - 1 ? exercise.tag : 'normal',
            repetitions: exercise.reps
          }))
        ),
        links: lib.links ?? [],
        isCustom: false
      });
    }
    return { day, muscles: [...groups.values()].slice(0, 4) };
  });

  const workoutPlan = await WeeklyPlan.findOneAndUpdate(
    { user: user._id },
    { $set: { days: workoutDays } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );

  const warnings = [
    ...(journey.warnings ?? []),
    ...(parsed.warnings ?? []),
    ...safety.warnings
  ];
  const disclaimers = [...new Set([...(journey.disclaimers ?? []), parsed.disclaimer || DISCLAIMER])];

  const updated = await Journey.findByIdAndUpdate(
    journey._id,
    {
      $set: {
        status: 'active',
        targets: {
          ...parsed.dailyTargets,
          mealSplit: parsed.mealSplit,
          stepsTarget: parsed.stepsTarget,
          weeklyWorkoutDays: parsed.weeklyWorkoutDays
        },
        dietPlanId: dietPlan._id,
        workoutPlanId: workoutPlan._id,
        citations,
        warnings,
        disclaimers
      }
    },
    { new: true }
  );

  return { updated, dietPlan, workoutPlan };
}

export async function generateJourneyPlan(user) {
  const journey = await getCurrentJourney(user);
  if (!journey) throw new AppError(400, 'JOURNEY_REQUIRED', 'Pehle journey select karo.');
  if (journey.status === 'active' && journey.targets?.calories) {
    return {
      journey: serialiseJourney(journey),
      targets: journey.targets,
      citations: journey.citations,
      warnings: journey.warnings,
      disclaimer: journey.disclaimers?.[0] ?? DISCLAIMER,
      alreadyGenerated: true
    };
  }

  const safety = validateJourneyInputs(journey.type, journey.inputs, user.profile ?? {});
  if (!safety.ok) {
    throw new AppError(422, 'UNSAFE_JOURNEY_INPUTS', safety.blockers[0].message, {
      blockers: safety.blockers,
      warnings: safety.warnings
    });
  }

  const quota = await consumeAssistantQuota(user.id);
  if (!quota.allowed) {
    const error = new AppError(
      429,
      'RATE_LIMITED',
      'Daily plan generation limit reached. Please try again after midnight.'
    );
    error.retryAfterSec = quota.retryAfterSec;
    throw error;
  }

  const stats = {
    providerCalls: 0,
    providerLatencyMs: 0,
    embeddingLatencyMs: 0,
    validationRetries: 0,
    safetyRetries: 0,
    safety: { blockers: 0, warnings: 0 }
  };

  try {
    const provider = getLlmProvider();
    const store = getVectorStore();
    const pool = await buildExercisePool(user.profile ?? {}, journey.inputs ?? {});
    const queryText = [
      journey.type.replace(/_/g, ' '),
      journey.inputs?.goal,
      journey.inputs?.focus,
      user.profile?.dietPreference,
      ...(user.profile?.allergies ?? [])
    ]
      .filter(Boolean)
      .join(' ')
      .slice(0, 1200);

    const embeddingStarted = Date.now();
    const embedding = await provider.embed([queryText]);
    stats.embeddingLatencyMs = Date.now() - embeddingStarted;

    const topics = TOPICS[journey.type] ?? ['general'];
    const matches = await store.search(embedding[0] ?? [], Math.max(env.RAG_TOP_K * 2, env.RAG_TOP_K), {
      topic: { $in: topics }
    });
    const chunks = matches
      .filter((chunk) => chunk.score >= env.RAG_MIN_SCORE)
      .slice(0, env.RAG_TOP_K);

    if (chunks.length === 0) {
      await refundAssistantQuota(quota.key).catch(() => {});
      return {
        fallback: true,
        message:
          'Guideline context sufficient nahi mila, isliye plan generate nahi kiya. Baad me try karo ya apna profile complete karo.',
        citations: [],
        meta: { provider: provider.name, chunks: 0, fallback: 'no_chunks_above_threshold' }
      };
    }

    const prompt = buildJourneyPrompt({
      journeyType: journey.type,
      inputs: journey.inputs,
      user,
      chunks,
      exercisePool: pool
    });

    const { parsed, safety: postSafety } = await generateValidated({
      provider,
      prompt,
      context: { profile: user.profile ?? {}, gender: user.gender, inputs: journey.inputs ?? {}, pool },
      stats
    });

    const citations = citationsFrom(chunks);
    const { updated, dietPlan } = await savePlan(user, journey, parsed, citations, postSafety);

    logger.info(
      {
        event: 'journey_generated',
        userId: String(user._id),
        journeyType: journey.type,
        provider: provider.name,
        chunks: chunks.length,
        providerLatencyMs: stats.providerLatencyMs,
        validationRetries: stats.validationRetries,
        safetyRetries: stats.safetyRetries
      },
      'journey plan generated'
    );

    return {
      journey: serialiseJourney(updated),
      targets: updated.targets,
      dietPlan: serialiseDiet(dietPlan),
      workoutPlan: parsed.workoutPlan,
      citations,
      warnings: updated.warnings,
      disclaimer: updated.disclaimers?.[0] ?? parsed.disclaimer ?? DISCLAIMER,
      meta: {
        provider: provider.name,
        chunks: chunks.length,
        topK: env.RAG_TOP_K,
        minScore: env.RAG_MIN_SCORE,
        providerCalls: stats.providerCalls,
        validationRetries: stats.validationRetries,
        safetyRetries: stats.safetyRetries
      }
    };
  } catch (error) {
    await refundAssistantQuota(quota.key).catch(() => {});
    logger.warn(
      { event: 'journey_generation_failed', userId: String(user._id), code: error.code },
      'journey generation failed'
    );
    throw error;
  }
}
