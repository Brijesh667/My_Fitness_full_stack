import mongoose from 'mongoose';
import { JOURNEY_STATUSES, JOURNEY_TYPES } from './enums.js';

const citationSchema = new mongoose.Schema(
  {
    source: { type: String, trim: true, maxlength: 100 },
    chunkId: { type: String, trim: true, maxlength: 100 }
  },
  { _id: false }
);

const targetsSchema = new mongoose.Schema(
  {
    calories: { type: Number, min: 1200, max: 6000 },
    proteinG: { type: Number, min: 30, max: 400 },
    carbsG: { type: Number, min: 50, max: 900 },
    fatG: { type: Number, min: 30, max: 300 },
    mealSplit: {
      morning: { type: Number, min: 0, max: 100 },
      afternoon: { type: Number, min: 0, max: 100 },
      evening: { type: Number, min: 0, max: 100 },
      night: { type: Number, min: 0, max: 100 }
    },
    stepsTarget: { type: Number, min: 3000, max: 20000 },
    weeklyWorkoutDays: { type: Number, min: 1, max: 7 }
  },
  { _id: false }
);

const journeySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: JOURNEY_TYPES, required: true },
    status: { type: String, enum: JOURNEY_STATUSES, default: 'draft' },
    inputs: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    targets: { type: targetsSchema },
    dietPlanId: { type: mongoose.Schema.Types.ObjectId, ref: 'DietPlan', default: null },
    workoutPlanId: { type: mongoose.Schema.Types.ObjectId, ref: 'WeeklyPlan', default: null },
    citations: { type: [citationSchema], default: [] },
    warnings: { type: [String], default: [] },
    disclaimers: { type: [String], default: [] }
  },
  { timestamps: true }
);

journeySchema.index({ user: 1, status: 1 });

export const Journey = mongoose.model('Journey', journeySchema);
export { targetsSchema };
