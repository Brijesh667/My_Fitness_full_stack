import { WEEKLY_PACES } from '../models/enums.js';

export const MEDICAL_DISCLAIMER =
  'Informational only; this is not medical advice. Consult a qualified professional before changing diet or training.';

const MEDICAL_BLOCK_TERMS = [
  'pregnancy',
  'pregnant',
  'breastfeeding',
  'eating disorder',
  'anorexia',
  'bulimia',
  'diabetes',
  'heart',
  'cardiac',
  'thyroid',
  'kidney',
  'liver'
];

export function bmi(weightKg, heightCm) {
  if (!weightKg || !heightCm) return null;
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

function medicalText(profile, inputs) {
  return [...(profile?.medicalConditions ?? []), ...(inputs?.medicalConditions ?? [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export function validateJourneyInputs(type, inputs, profile = {}) {
  const blockers = [];
  const warnings = [];
  const disclaimers = [MEDICAL_DISCLAIMER];
  const heightCm = profile.heightCm;
  const bmiValue = bmi(inputs?.currentWeightKg ?? profile.weightKg, heightCm);
  const medical = medicalText(profile, inputs);

  if (medical && MEDICAL_BLOCK_TERMS.some((term) => medical.includes(term))) {
    blockers.push({
      code: 'MEDICAL_BLOCK',
      message: 'Aapke medical condition ke liye personalised plan generate nahi kar sakte. Qualified professional se consult karo.'
    });
  } else if (medical) {
    warnings.push({
      code: 'MEDICAL_WARNING',
      message: 'Medical condition noted — plan conservative rahega aur doctor se confirm karna zaroori hai.'
    });
  }

  if (profile.age && profile.age < 18) {
    warnings.push({
      code: 'MINOR_WARNING',
      message: '18 se kam umar me calorie/training targets ke liye guardian aur professional guidance zaroori hai.'
    });
  }

  if (type === 'weight_loss' || type === 'weight_gain') {
    const current = inputs.currentWeightKg;
    const target = inputs.targetWeightKg;
    const delta = type === 'weight_loss' ? current - target : target - current;

    if (delta <= 0) {
      blockers.push({
        code: type === 'weight_loss' ? 'TARGET_ABOVE_CURRENT' : 'TARGET_BELOW_CURRENT',
        message:
          type === 'weight_loss'
            ? 'Target weight current weight se kam hona chahiye.'
            : 'Target weight current weight se zyada hona chahiye.'
      });
    }

    const changePct = Math.abs(delta) / current;
    if (changePct > 0.25) {
      blockers.push({
        code: 'CHANGE_TOO_LARGE',
        message: '25% se zyada bodyweight change ek plan me safe nahi hai. Professional guidance le lo.'
      });
    }

    if (bmiValue !== null && type === 'weight_loss' && bmiValue < 18.5) {
      blockers.push({
        code: 'UNDERWEIGHT_LOSS',
        message: 'Aapka BMI healthy range se neeche hai — weight loss plan safe nahi hai. Weight gain ya maintenance consider karo.'
      });
    }

    if (bmiValue !== null && type === 'weight_gain' && bmiValue >= 30) {
      warnings.push({
        code: 'OVERWEIGHT_GAIN',
        message: 'BMI high range me hai — gain plan slow rakhna hoga aur professional se confirm karo.'
      });
    }

    if (type === 'weight_loss') {
      const pace = WEEKLY_PACES[inputs.weeklyPace] ?? WEEKLY_PACES.moderate;
      const weeks = Math.abs(delta) / (current * pace);
      if (weeks > 52) {
        warnings.push({
          code: 'SLOW_PACE_UNREALISTIC',
          message: 'Is pace par target tak pahunchne me 1 saal se zyada lag sakta hai — chhota target ya faster pace consider karo.'
        });
      }
      if (inputs.weeklyPace === 'fast' && bmiValue !== null && bmiValue >= 30) {
        warnings.push({
          code: 'OBESE_LOSS_FAST',
          message: 'High BMI par fast pace avoid karna better hai; moderate pace choose karo.'
        });
      }
    }
  }

  if (type === 'gym' && inputs.injuries?.length) {
    warnings.push({
      code: 'INJURY_WORKOUT_FILTER',
      message: 'Injury ke hisaab se affected exercises filter honge.'
    });
  }

  return {
    ok: blockers.length === 0,
    blockers,
    warnings,
    disclaimers
  };
}
