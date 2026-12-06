export function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function proteinScore(proteinG, weightKg) {
  if (!weightKg || !proteinG) return 0;
  const perKg = proteinG / weightKg;
  if (perKg >= 1.2 && perKg <= 2.0) return 100;
  if (perKg < 1.2) return clampScore(((perKg - 0.8) / 0.4) * 100);
  return clampScore(((2.5 - perKg) / 0.5) * 100);
}

export function calorieScore(eaten, target) {
  if (!target) return 0;
  return clampScore(100 - (Math.abs(eaten - target) / target) * 100);
}

export function dietHealthFor({ days, weightKg }) {
  const logged = days.filter((day) => day.logged);
  if (logged.length === 0) {
    return {
      score: 0,
      components: { calorieAdherence: 0, proteinAdequacy: 0, mealRegularity: 0, entrySpread: 0 },
      issues: ['Abhi tak koi meal log nahi hua.']
    };
  }

  const calorieAdherence = clampScore(
    logged.reduce((sum, day) => sum + calorieScore(day.eaten, day.target), 0) / logged.length
  );
  const proteinAdequacy = clampScore(
    logged.reduce((sum, day) => sum + proteinScore(day.proteinG, weightKg), 0) / logged.length
  );
  const mealRegularity = clampScore(
    logged.reduce((sum, day) => sum + Math.min(100, (day.filledSlots / 4) * 100), 0) / logged.length
  );
  const entrySpread = clampScore(
    logged.reduce((sum, day) => sum + Math.min(100, (day.uniqueSlots / 4) * 100), 0) / logged.length
  );

  const issues = [];
  if (calorieAdherence < 70) issues.push('Calories target se kaafi door hain.');
  if (proteinAdequacy < 50) issues.push('Protein kam hai — har meal me protein source add karo.');
  if (mealRegularity < 50) issues.push('Meals skip ho rahe hain — 4 slots me divide karo.');
  if (entrySpread < 40) issues.push('Entries din ke ek hi hisse me cluster hain.');

  return {
    score: clampScore(
      calorieAdherence * 0.4 + proteinAdequacy * 0.25 + mealRegularity * 0.2 + entrySpread * 0.15
    ),
    components: { calorieAdherence, proteinAdequacy, mealRegularity, entrySpread },
    issues
  };
}
