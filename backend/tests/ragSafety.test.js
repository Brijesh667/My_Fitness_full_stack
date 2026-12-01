import { describe, it, expect } from 'vitest';
import {
  allergenKeys,
  checkAllergens,
  checkCalorieSanity,
  checkDietPreference,
  describeSafetyIssues,
  runSafetyChecks
} from '../src/services/safetyCheck.js';

describe('allergen checks', () => {
  it('matches common synonyms in both directions', () => {
    expect(checkAllergens([{ name: 'Groundnut chutney' }], ['peanut'])).toEqual([
      { item: 'Groundnut chutney', allergy: 'peanut', matched: 'groundnut' }
    ]);
    expect(checkAllergens([{ name: 'Moongphali bar' }], ['peanuts'])).toHaveLength(1);
    expect(checkAllergens([{ name: 'Paneer tikka' }], ['dairy'])).toHaveLength(1);
    expect(checkAllergens([{ name: 'Curd rice' }], ['milk'])).toHaveLength(1);
    expect(checkAllergens([{ name: 'Ghee rice' }], ['dairy'])).toHaveLength(1);
    expect(allergenKeys('lactose')).toContain('dairy');
    expect(allergenKeys('tree nuts')).toContain('tree_nut');
  });

  it('does not flag plant-based lookalikes as dairy', () => {
    expect(checkAllergens([{ name: 'Coconut milk curry' }], ['dairy'])).toEqual([]);
    expect(checkAllergens([{ name: 'Peanut butter toast' }], ['dairy'])).toEqual([]);
    expect(checkAllergens([{ name: 'Peanut butter toast' }], ['peanut'])).toHaveLength(1);
  });
});

describe('diet preference checks', () => {
  it('rejects meat and fish for vegetarian and eggetarian preferences', () => {
    expect(checkDietPreference('veg', [{ name: 'Chicken curry' }])).toEqual([
      { item: 'Chicken curry', preference: 'veg', matched: 'chicken' }
    ]);
    expect(checkDietPreference('eggetarian', [{ name: 'Grilled fish' }])).toHaveLength(1);
  });

  it('allows eggs for eggetarians but not for vegetarians or vegans', () => {
    expect(checkDietPreference('eggetarian', [{ name: 'Vegetable omelette' }])).toEqual([]);
    expect(checkDietPreference('veg', [{ name: 'Egg fried rice' }])).toHaveLength(1);
    expect(checkDietPreference('vegan', [{ name: 'Egg fried rice' }])).toHaveLength(1);
  });

  it('rejects dairy for vegans but not vegetarians', () => {
    expect(checkDietPreference('vegan', [{ name: 'Paneer curry' }, { name: 'Curd rice' }])).toHaveLength(2);
    expect(checkDietPreference('veg', [{ name: 'Paneer curry' }, { name: 'Curd rice' }])).toEqual([]);
  });
});

describe('calorie sanity', () => {
  it('warns below 1200 and above 5000 calories', () => {
    expect(
      checkCalorieSanity({ dailyTargets: { calories: 1000, proteinG: 80 } }, 'plan', {})
    ).toHaveLength(1);
    expect(
      checkCalorieSanity({ dailyTargets: { calories: 5500, proteinG: 80 } }, 'plan', {})
    ).toHaveLength(1);
    expect(
      checkCalorieSanity({ dailyTargets: { calories: 1200, proteinG: 80 } }, 'plan', {})
    ).toEqual([]);
    expect(
      checkCalorieSanity({ dailyTargets: { calories: 5000, proteinG: 80 } }, 'plan', {})
    ).toEqual([]);
  });

  it('warns when protein exceeds 2.5 g per kg bodyweight', () => {
    const parsed = { dailyTargets: { calories: 2200, proteinG: 180 } };
    expect(checkCalorieSanity(parsed, 'plan', { weightKg: 70 })).toHaveLength(1);
    expect(checkCalorieSanity(parsed, 'plan', { weightKg: 80 })).toEqual([]);
  });
});

describe('combined safety checks', () => {
  it('blocks a plan with an allergen and a diet conflict', () => {
    const plan = {
      days: [
        {
          day: 'mon',
          meals: [
            {
              type: 'lunch',
              items: [
                { name: 'Peanut chicken curry', quantity: 1, unit: 'serving', calories: 500, proteinG: 30, carbsG: 20, fatG: 20 }
              ]
            }
          ]
        }
      ],
      dailyTargets: { calories: 2000, proteinG: 150, carbsG: 200, fatG: 60 }
    };

    const safety = runSafetyChecks({
      parsed: plan,
      mode: 'plan',
      input: { allergies: ['peanuts'], dietPreference: 'veg' },
      profile: { weightKg: 70 }
    });

    expect(safety.ok).toBe(false);
    expect(safety.allergenHits).toHaveLength(1);
    expect(safety.dietHits).toHaveLength(1);
    expect(describeSafetyIssues(safety)).toMatch(/Allergy conflicts/);
    expect(describeSafetyIssues(safety)).toMatch(/Diet preference conflicts/);
  });

  it('passes a safe vegetarian plan and keeps calorie warnings', () => {
    const safety = runSafetyChecks({
      parsed: {
        days: [
          {
            day: 'mon',
            meals: [{ type: 'lunch', items: [{ name: 'Dal and rice' }] }]
          }
        ],
        dailyTargets: { calories: 1100, proteinG: 80 }
      },
      mode: 'plan',
      input: { allergies: ['peanut'], dietPreference: 'veg' },
      profile: { weightKg: 70 }
    });

    expect(safety.ok).toBe(true);
    expect(safety.warnings.length).toBe(1);
  });
});
