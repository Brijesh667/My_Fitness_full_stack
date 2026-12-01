const ALLERGEN_SYNONYMS = {
  peanut: ['peanut', 'peanuts', 'groundnut', 'groundnuts', 'moongphali', 'arachis'],
  dairy: [
    'milk',
    'dairy',
    'paneer',
    'curd',
    'yogurt',
    'yoghurt',
    'cheese',
    'ghee',
    'butter',
    'cream',
    'khoya',
    'khoa',
    'malai',
    'whey',
    'buttermilk',
    'lassi',
    'casein',
    'lactose'
  ],
  egg: ['egg', 'eggs', 'omelette', 'omelet', 'mayonnaise', 'mayo', 'albumin', 'albumen'],
  soy: ['soy', 'soya', 'tofu', 'tempeh', 'edamame', 'soybean', 'soybeans'],
  tree_nut: [
    'almond',
    'almonds',
    'cashew',
    'cashews',
    'pistachio',
    'pistachios',
    'walnut',
    'walnuts',
    'hazelnut',
    'hazelnuts',
    'pecan',
    'pecans',
    'macadamia',
    'brazil nut',
    'pine nut',
    'nut',
    'nuts'
  ],
  wheat_gluten: [
    'wheat',
    'atta',
    'maida',
    'bread',
    'roti',
    'chapati',
    'chapatti',
    'pasta',
    'semolina',
    'suji',
    'rava',
    'gluten',
    'naan',
    'paratha',
    'cereal'
  ],
  fish: [
    'fish',
    'salmon',
    'tuna',
    'cod',
    'sardine',
    'mackerel',
    'tilapia',
    'rohu',
    'pomfret',
    'anchovy',
    'anchovies',
    'seafood'
  ],
  shellfish: ['shrimp', 'prawn', 'prawns', 'crab', 'lobster', 'shellfish', 'clam', 'mussel', 'oyster', 'squid'],
  sesame: ['sesame', 'til', 'tahini', 'gingelly'],
  mustard: ['mustard', 'sarson', 'rai']
};

const NON_VEG_TERMS = [
  'chicken',
  'fish',
  'mutton',
  'beef',
  'pork',
  'prawn',
  'prawns',
  'shrimp',
  'crab',
  'lobster',
  'salmon',
  'tuna',
  'lamb',
  'turkey',
  'bacon',
  'ham',
  'sausage',
  'seafood',
  'anchovy',
  'sardine',
  'mackerel',
  'rohu',
  'pomfret',
  'keema',
  'kheema',
  'meat',
  'gelatin'
];

const EGG_TERMS = ['egg', 'eggs', 'omelette', 'omelet', 'mayonnaise', 'mayo', 'albumin', 'albumen'];
const DAIRY_TERMS = [
  'milk',
  'dairy',
  'paneer',
  'curd',
  'yogurt',
  'yoghurt',
  'cheese',
  'ghee',
  'butter',
  'cream',
  'khoya',
  'khoa',
  'malai',
  'whey',
  'buttermilk',
  'lassi',
  'casein',
  'honey'
];

const PLANT_MILK_LOOKALIKES = [
  'coconut milk',
  'almond milk',
  'soy milk',
  'soya milk',
  'oat milk',
  'rice milk',
  'cashew milk',
  'peanut butter',
  'almond butter',
  'cashew butter',
  'cocoa butter',
  'coconut cream'
];

export function normalizeText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function hasTerm(text, term) {
  const haystack = normalizeText(text);
  const needle = normalizeText(term);
  if (!haystack || !needle) return false;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|\\s)${escaped}(\\s|$)`, 'i').test(haystack);
}

function isPlantLookalike(itemName, keyword) {
  const item = normalizeText(itemName);
  const term = normalizeText(keyword);
  if (!['milk', 'butter', 'cream'].includes(term)) return false;
  return PLANT_MILK_LOOKALIKES.some((phrase) => item.includes(normalizeText(phrase)));
}

export function allergenKeys(allergy) {
  const keys = new Set();
  for (const [key, synonyms] of Object.entries(ALLERGEN_SYNONYMS)) {
    if (hasTerm(allergy, key) || synonyms.some((synonym) => hasTerm(allergy, synonym))) {
      keys.add(key);
    }
  }
  return [...keys];
}

export function checkAllergens(items, allergies = []) {
  const hits = [];
  const seen = new Set();

  for (const allergy of allergies) {
    const keys = allergenKeys(allergy);
    for (const key of keys) {
      for (const item of items) {
        if (!item?.name) continue;
        const keyword = ALLERGEN_SYNONYMS[key].find(
          (term) => hasTerm(item.name, term) && !isPlantLookalike(item.name, term)
        );
        if (!keyword) continue;
        const signature = `${item.name}|${allergy}|${keyword}`;
        if (seen.has(signature)) continue;
        seen.add(signature);
        hits.push({ item: item.name, allergy, matched: keyword });
      }
    }
  }

  return hits;
}

export function checkDietPreference(dietPreference, items = []) {
  const preference = normalizeText(dietPreference) || 'any';
  if (!['veg', 'vegan', 'eggetarian'].includes(preference)) return [];

  const forbidden = new Set(NON_VEG_TERMS.map(normalizeText));
  if (preference === 'veg' || preference === 'vegan') {
    EGG_TERMS.forEach((term) => forbidden.add(normalizeText(term)));
  }
  if (preference === 'vegan') {
    DAIRY_TERMS.forEach((term) => forbidden.add(normalizeText(term)));
  }

  const hits = [];
  for (const item of items) {
    if (!item?.name) continue;
    const itemText = normalizeText(item.name);
    const keyword = [...forbidden].find((term) =>
      new RegExp(`(^|\\s)${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`, 'i').test(itemText)
    );
    if (keyword && !isPlantLookalike(item.name, keyword)) {
      hits.push({ item: item.name, preference, matched: keyword });
    }
  }
  return hits;
}

export function checkCalorieSanity(parsed, mode, profile = {}) {
  if (mode !== 'plan' || !parsed?.dailyTargets) return [];

  const warnings = [];
  const { calories, proteinG } = parsed.dailyTargets;
  if (calories < 1200) {
    warnings.push('Daily calories are below 1200 kcal; avoid very-low-calorie targets without supervision.');
  }
  if (calories > 5000) {
    warnings.push('Daily calories are above 5000 kcal; review this target with a professional.');
  }
  const weightKg = Number(profile.weightKg);
  if (weightKg > 0 && proteinG / weightKg > 2.5) {
    warnings.push('Protein is above 2.5 g per kg bodyweight; this is higher than needed for most people.');
  }
  return warnings;
}

export function collectFoodItems(parsed, mode) {
  if (mode === 'meal') return parsed?.meal?.items ?? [];
  if (mode !== 'plan') return [];
  return (parsed?.days ?? []).flatMap((day) =>
    (day.meals ?? []).flatMap((meal) => meal.items ?? [])
  );
}

export function describeSafetyIssues(safety) {
  const lines = [];
  if (safety.allergenHits.length) {
    lines.push(
      `Allergy conflicts: ${safety.allergenHits
        .map((hit) => `"${hit.item}" (${hit.matched})`)
        .join(', ')}. Remove or replace every flagged item.`
    );
  }
  if (safety.dietHits.length) {
    lines.push(
      `Diet preference conflicts: ${safety.dietHits
        .map((hit) => `"${hit.item}" (${hit.matched})`)
        .join(', ')}. Remove or replace every flagged item.`
    );
  }
  return lines.join('\n');
}

/**
 * Deterministic post-generation checks. Structured meal items are always
 * checked; calorie warnings never block a response.
 */
export function runSafetyChecks({ parsed, mode, input = {}, profile = {} }) {
  const items = collectFoodItems(parsed, mode);
  const allergies = [...(profile.allergies ?? []), ...(input.allergies ?? [])].filter(Boolean);
  const dietPreference = input.dietPreference ?? profile.dietPreference ?? 'any';

  const allergenHits = checkAllergens(items, allergies);
  const dietHits = checkDietPreference(dietPreference, items);
  const warnings = checkCalorieSanity(parsed, mode, profile);

  return {
    ok: allergenHits.length === 0 && dietHits.length === 0,
    allergenHits,
    dietHits,
    warnings
  };
}
