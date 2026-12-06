import { removeAvatar, storeAvatar } from '../config/cloudinary.js';
import { Journey } from '../models/Journey.js';
import { badRequest } from '../utils/appError.js';

function cleanProfile(profile) {
  const cleaned = {};
  for (const [key, value] of Object.entries(profile ?? {})) {
    if (value === null || value === undefined || value === '') continue;
    if (Array.isArray(value) && value.length === 0) continue;
    cleaned[key] = value;
  }
  return cleaned;
}

export async function updateProfile(user, input) {
  if (input.name !== undefined) user.name = input.name;

  if (input.profile !== undefined) {
    user.profile = cleanProfile({ ...(user.profile?.toObject?.() ?? user.profile), ...input.profile });
  }

  await user.save();
  return user;
}

export async function setAvatar(user, file) {
  if (!file) throw badRequest('Choose an image to upload');

  const previousPublicId = user.avatarPublicId;
  const { url, publicId } = await storeAvatar(file.buffer, file.mimetype);
  user.avatarUrl = url;
  user.avatarPublicId = publicId;
  await user.save();

  if (previousPublicId) {
    await removeAvatar(previousPublicId).catch(() => {});
  }

  return user;
}

export async function clearAvatar(user) {
  const publicId = user.avatarPublicId;
  user.avatarUrl = undefined;
  user.avatarPublicId = undefined;
  await user.save();
  if (publicId) await removeAvatar(publicId).catch(() => {});
  return user;
}

const FIELD_META = {
  age: { label: 'Age', why: 'Calorie target calculate karne ke liye' },
  heightCm: { label: 'Height', why: 'BMI aur calorie target ke liye' },
  weightKg: { label: 'Current weight', why: 'Journey aur calorie target ka base' },
  activityLevel: { label: 'Activity level', why: 'Daily calorie burn estimate ke liye' },
  dietPreference: { label: 'Diet type', why: 'Diet plan safe aur relevant banane ke liye' },
  allergies: { label: 'Allergies', why: 'Meals me allergens avoid karne ke liye' },
  injuries: { label: 'Injuries', why: 'Workout exercises filter karne ke liye' },
  medicalConditions: { label: 'Medical conditions', why: 'Safety warnings aur plan limits ke liye' },
  equipment: { label: 'Equipment', why: 'Available equipment ke hisaab se exercises' },
  workoutDaysPerWeek: { label: 'Workout days', why: 'Weekly workout schedule ke liye' }
};

function filled(value) {
  if (value === null || value === undefined || value === '') return false;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

export async function getProfileCompletion(user) {
  const profile = user.profile?.toObject?.() ?? user.profile ?? {};
  const journey = await Journey.findOne({
    user: user._id,
    status: { $in: ['draft', 'generating', 'active'] }
  })
    .sort({ createdAt: -1 })
    .lean();

  const journeyFields = {
    weight_loss: ['weightKg', 'heightCm', 'age', 'activityLevel'],
    weight_gain: ['weightKg', 'heightCm', 'age', 'activityLevel'],
    gym: ['equipment', 'workoutDaysPerWeek', 'injuries', 'activityLevel'],
    maintain_fitness: ['activityLevel', 'heightCm', 'weightKg']
  };

  const required = new Set([
    'heightCm',
    'age',
    'activityLevel',
    'weightKg',
    'dietPreference',
    'allergies',
    ...(journey?.type ? journeyFields[journey.type] ?? [] : [])
  ]);

  const missing = [...required]
    .filter((field) => !filled(profile[field]))
    .map((field) => ({
      field,
      label: FIELD_META[field]?.label ?? field,
      why: FIELD_META[field]?.why ?? 'Plan personalise karne ke liye',
      requiredFor: journey ? 'journey' : 'plan'
    }));

  const total = required.size;
  const completionPct = total === 0 ? 100 : Math.round(((total - missing.length) / total) * 100);

  return {
    completionPct,
    missing,
    journey: journey ? { type: journey.type, status: journey.status } : { type: null, status: null }
  };
}
