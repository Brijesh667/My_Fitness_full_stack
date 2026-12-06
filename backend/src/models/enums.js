export const GENDERS = ['male', 'female', 'other', 'prefer_not_to_say'];

export const JOURNEY_TYPES = ['weight_loss', 'weight_gain', 'gym', 'maintain_fitness'];

export const JOURNEY_STATUSES = ['draft', 'generating', 'active', 'finished'];

export const ACTIVITY_LEVELS = [
  'sedentary',
  'lightly_active',
  'moderately_active',
  'very_active',
  'extremely_active'
];

export const EQUIPMENT = [
  'bodyweight',
  'dumbbells',
  'barbell',
  'machines',
  'resistance_bands',
  'cardio_machine'
];

export const CONTRAINDICATIONS = ['lower_back', 'knee', 'shoulder', 'wrist', 'neck', 'hip', 'ankle'];

export const MEAL_SLOTS = ['morning', 'afternoon', 'evening', 'night'];

export const GYM_GOALS = ['muscle_gain', 'strength', 'recomposition'];

export const MAINTAIN_FOCUS = ['general_fitness', 'steps_first', 'stay_active'];

export const WEEKLY_PACES = {
  slow: 0.0025,
  moderate: 0.005,
  aggressive: 0.0075,
  fast: 0.01
};

export const SLOT_WINDOWS = {
  morning: { start: '05:00', end: '11:59' },
  afternoon: { start: '12:00', end: '16:59' },
  evening: { start: '17:00', end: '20:59' },
  night: { start: '21:00', end: '04:59' }
};

export const JOURNEY_TO_DIET_GOAL = {
  weight_loss: 'fat_loss',
  weight_gain: 'weight_gain',
  gym: 'muscle_gain',
  maintain_fitness: 'maintain'
};
