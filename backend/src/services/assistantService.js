import { env } from '../config/env.js';
import { getLlmProvider } from '../llm/index.js';
import { parseJsonText } from '../llm/parse.js';
import {
  DISCLAIMER,
  SAFE_FALLBACK_ANSWER,
  SYSTEM_PROMPT,
  buildPrompt,
  buildQuery,
  sanitizeProfile
} from '../rag/prompts.js';
import { getVectorStore } from '../rag/store.js';
import {
  answerResponseSchema,
  mealResponseSchema,
  planResponseSchema
} from '../validators/assistant.js';
import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';
import { describeSafetyIssues, runSafetyChecks } from './safetyCheck.js';

const SCHEMAS = {
  plan: planResponseSchema,
  meal: mealResponseSchema,
  answer: answerResponseSchema
};

export function isQuestion(query) {
  const text = String(query ?? '').trim();
  if (!text) return false;
  if (/\?\s*$/.test(text)) return true;
  return /^(what|how|why|when|which|who|can|should|is|are|do|does|will|would|could|tell me|explain)\b/i.test(
    text
  );
}

export function resolveAssistantMode(input = {}) {
  if (SCHEMAS[input.mode]) return input.mode;
  return isQuestion(input.query) ? 'answer' : 'plan';
}

function topicFilter(goal) {
  const topics = goal ? [goal] : [];
  if (!topics.includes('general')) topics.push('general');
  return { topic: { $in: topics } };
}

function retrievedCitations(chunks) {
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

function safeFallback({ providerName, topK, minScore, droppedByThreshold, reason }) {
  return {
    mode: 'answer',
    answer: SAFE_FALLBACK_ANSWER,
    assumptions: ['insufficient guideline context'],
    warnings: [
      'No trusted guideline chunk passed the similarity threshold, so no personalised plan was generated.'
    ],
    citations: [],
    disclaimer: DISCLAIMER,
    meta: {
      chunks: 0,
      provider: providerName,
      topK,
      minScore,
      droppedByThreshold,
      fallback: reason
    }
  };
}

async function generateValidated({ provider, schema, prompt, mode, input, profile, stats }) {
  let currentPrompt = prompt;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    stats.providerCalls += 1;
    const startedAt = Date.now();
    let output;
    try {
      output = await provider.generate({
        system: SYSTEM_PROMPT,
        user: currentPrompt
      });
    } finally {
      stats.providerLatencyMs += Date.now() - startedAt;
    }

    const parsed = parseJsonText(output);
    const result = schema.safeParse(parsed);

    if (!result.success) {
      stats.validationRetries += 1;
      if (attempt === 0) {
        const details = result.error.issues
          .slice(0, 6)
          .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
          .join('; ');
        currentPrompt = `${prompt}\n\nVALIDATION_ERRORS:\n${details}\nReturn corrected JSON only, matching OUTPUT_SCHEMA.`;
        continue;
      }
      throw new AppError(
        502,
        'AI_INVALID_OUTPUT',
        'The assistant could not produce a valid response. Please try again.'
      );
    }

    const safety = runSafetyChecks({ parsed: result.data, mode, input, profile });
    stats.safety = {
      allergens: safety.allergenHits.length,
      diet: safety.dietHits.length,
      warnings: safety.warnings.length
    };

    if (!safety.ok) {
      if (attempt === 0) {
        stats.safetyRetries += 1;
        currentPrompt = `${prompt}\n\nSAFETY_REVIEW:\n${describeSafetyIssues(
          safety
        )}\nReturn corrected JSON only, matching OUTPUT_SCHEMA.`;
        continue;
      }
      throw new AppError(
        502,
        'AI_SAFETY_BLOCKED',
        'The assistant could not produce a draft that respects your allergies and diet. Please try again.'
      );
    }

    return { parsed: result.data, safety };
  }

  throw new AppError(
    502,
    'AI_INVALID_OUTPUT',
    'The assistant could not produce a valid response. Please try again.'
  );
}

function logResult(payload) {
  logger.info({ event: 'assistant_request', ...payload }, 'assistant request completed');
}

export async function runAssistant(user, input, deps = {}) {
  const startedAt = Date.now();
  const mode = resolveAssistantMode(input);
  const provider = deps.provider ?? getLlmProvider();
  const store = deps.vectorStore ?? getVectorStore();
  const topK = deps.topK ?? env.RAG_TOP_K;
  const minScore = deps.minScore ?? env.RAG_MIN_SCORE;
  const profile = sanitizeProfile(user);
  const goal = input.goal ?? profile.goal;
  const userId = String(user?._id ?? user?.id ?? '');
  const stats = {
    providerCalls: 0,
    providerLatencyMs: 0,
    embeddingLatencyMs: 0,
    validationRetries: 0,
    safetyRetries: 0,
    safety: { allergens: 0, diet: 0, warnings: 0 }
  };

  try {
    const queryText = buildQuery(input, user);
    const embedStartedAt = Date.now();
    const embedding = await provider.embed([queryText], { taskType: 'RETRIEVAL_QUERY' });
    stats.embeddingLatencyMs = Date.now() - embedStartedAt;
    const fetchK = deps.fetchK ?? Math.max(topK * 2, topK);
    const matches = await store.search(embedding[0] ?? [], fetchK, topicFilter(goal));
    const chunks = matches.filter((chunk) => chunk.score >= minScore).slice(0, topK);
    const droppedByThreshold = matches.length - chunks.length;

    if (chunks.length === 0) {
      const response = safeFallback({
        providerName: provider.name ?? 'unknown',
        topK,
        minScore,
        droppedByThreshold,
        reason: 'no_chunks_above_threshold'
      });
      logResult({
        userId,
        mode,
        retrievedChunkIds: [],
        retrievedScores: [],
        droppedByThreshold,
        providerLatencyMs: stats.providerLatencyMs,
        embeddingLatencyMs: stats.embeddingLatencyMs,
        providerCalls: stats.providerCalls,
        validationRetries: stats.validationRetries,
        safetyRetries: stats.safetyRetries,
        safety: stats.safety,
        fallback: true,
        totalLatencyMs: Date.now() - startedAt
      });
      return response;
    }

    const prompt = buildPrompt({ input, user, chunks, mode });
    const { parsed, safety } = await generateValidated({
      provider,
      schema: SCHEMAS[mode],
      prompt,
      mode,
      input,
      profile,
      stats
    });

    const citations = retrievedCitations(chunks);
    const warnings = [...(parsed.warnings ?? []), ...(safety.warnings ?? [])];
    const assumptions = [...(parsed.assumptions ?? [])];
    const meta = {
      chunks: chunks.length,
      provider: provider.name ?? 'unknown',
      topK,
      minScore,
      droppedByThreshold
    };

    logResult({
      userId,
      mode,
      retrievedChunkIds: chunks.map((chunk) => chunk.id ?? chunk._id),
      retrievedScores: chunks.map((chunk) => Number(Number(chunk.score).toFixed(4))),
      droppedByThreshold,
      providerLatencyMs: stats.providerLatencyMs,
      embeddingLatencyMs: stats.embeddingLatencyMs,
      providerCalls: stats.providerCalls,
      validationRetries: stats.validationRetries,
      safetyRetries: stats.safetyRetries,
      safety: stats.safety,
      fallback: false,
      totalLatencyMs: Date.now() - startedAt
    });

    if (mode === 'plan') {
      return {
        mode: 'plan',
        plan: {
          ...parsed,
          assumptions,
          warnings,
          citations,
          disclaimer: DISCLAIMER
        },
        meta
      };
    }

    if (mode === 'meal') {
      return {
        mode: 'meal',
        meal: parsed.meal,
        assumptions,
        warnings,
        citations,
        disclaimer: DISCLAIMER,
        meta
      };
    }

    return {
      mode: 'answer',
      answer: parsed.answer,
      assumptions,
      warnings,
      citations,
      disclaimer: DISCLAIMER,
      meta
    };
  } catch (error) {
    logger.warn(
      {
        event: 'assistant_request_failed',
        userId,
        mode,
        code: error.code ?? 'UNKNOWN',
        providerCalls: stats.providerCalls,
        providerLatencyMs: stats.providerLatencyMs,
        embeddingLatencyMs: stats.embeddingLatencyMs,
        validationRetries: stats.validationRetries,
        safetyRetries: stats.safetyRetries,
        safety: stats.safety,
        totalLatencyMs: Date.now() - startedAt
      },
      'assistant request failed'
    );
    throw error;
  }
}
