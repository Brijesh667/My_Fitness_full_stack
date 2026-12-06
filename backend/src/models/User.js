import mongoose from 'mongoose';
import { ACTIVITY_LEVELS, EQUIPMENT, GENDERS } from './enums.js';

export const MUSCLES = [
  'chest',
  'back',
  'lats',
  'traps',
  'lower_back',
  'shoulders',
  'front_delts',
  'side_delts',
  'rear_delts',
  'biceps',
  'triceps',
  'forearms',
  'neck',
  'abs',
  'obliques',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'adductors',
  'abductors',
  'full_body',
  'cardio'
];

const profileSchema = new mongoose.Schema(
  {
    age: {
      type: Number,
      min: 13,
      max: 100,
      validate: { validator: Number.isInteger, message: 'Age must be a whole number' }
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say']
    },
    heightCm: { type: Number, min: 50, max: 260 },
    weightKg: { type: Number, min: 20, max: 400 },
    goal: {
      type: String,
      enum: ['fat_loss', 'muscle_gain', 'weight_gain', 'maintain', 'strength']
    },
    experience: { type: String, enum: ['beginner', 'intermediate', 'advanced'] },
    dietPreference: { type: String, enum: ['veg', 'non_veg', 'eggetarian', 'vegan'] },
    allergies: {
      type: [String],
      default: [],
      validate: [
        { validator: (items) => items.length <= 10, message: 'List at most 10 allergies' },
        {
          validator: (items) => items.every((item) => item.length >= 1 && item.length <= 30),
          message: 'Each allergy must be 1–30 characters'
        }
      ]
    },
    activityLevel: { type: String, enum: ACTIVITY_LEVELS },
    injuries: {
      type: [String],
      default: [],
      validate: [
        { validator: (items) => items.length <= 10, message: 'List at most 10 injuries' },
        {
          validator: (items) => items.every((item) => item.length >= 1 && item.length <= 30),
          message: 'Each injury must be 1–30 characters'
        }
      ]
    },
    medicalConditions: {
      type: [String],
      default: [],
      validate: [
        { validator: (items) => items.length <= 10, message: 'List at most 10 conditions' },
        {
          validator: (items) => items.every((item) => item.length >= 1 && item.length <= 30),
          message: 'Each condition must be 1–30 characters'
        }
      ]
    },
    equipment: {
      type: [{ type: String, enum: EQUIPMENT }],
      default: [],
      validate: { validator: (items) => items.length <= 6, message: 'Choose at most 6 equipment types' }
    },
    workoutDaysPerWeek: {
      type: Number,
      min: 1,
      max: 7,
      validate: { validator: Number.isInteger, message: 'Workout days must be a whole number' }
    }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 30 },
    gender: { type: String, enum: GENDERS, default: 'prefer_not_to_say' },
    email: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      maxlength: 100
    },
    phone: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      maxlength: 20
    },
    passwordHash: { type: String, required: true, select: false },
    avatarUrl: { type: String },
    avatarPublicId: { type: String },
    profile: { type: profileSchema, default: () => ({}) }
  },
  { timestamps: true }
);

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    gender: this.gender ?? 'prefer_not_to_say',
    email: this.email ?? null,
    phone: this.phone ?? null,
    avatarUrl: this.avatarUrl ?? null,
    profile: this.profile?.toObject?.() ?? {},
    createdAt: this.createdAt
  };
};

export const User = mongoose.model('User', userSchema);
