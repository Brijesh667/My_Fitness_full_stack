import { Journey } from '../models/Journey.js';
import { AppError, notFound } from '../utils/appError.js';
import { validateJourneyInputs } from './journeySafety.js';

export function serialiseJourney(journey) {
  if (!journey) return null;
  const data = journey.toObject ? journey.toObject() : { ...journey };
  delete data.__v;
  delete data.user;
  return data;
}

export async function getCurrentJourney(user) {
  return Journey.findOne({
    user: user._id,
    status: { $in: ['draft', 'generating', 'active'] }
  }).sort({ createdAt: -1 });
}

export async function listJourneys(user) {
  return Journey.find({ user: user._id }).sort({ createdAt: -1 }).limit(20);
}

export async function createJourney(user, inputs) {
  const safety = validateJourneyInputs(inputs.type, inputs, user.profile ?? {});
  if (!safety.ok) {
    throw new AppError(422, 'UNSAFE_JOURNEY_INPUTS', safety.blockers[0].message, {
      blockers: safety.blockers,
      warnings: safety.warnings
    });
  }

  await Journey.updateMany(
    { user: user._id, status: { $in: ['draft', 'generating', 'active'] } },
    { $set: { status: 'finished' } }
  );

  return Journey.create({
    user: user._id,
    type: inputs.type,
    status: 'draft',
    inputs,
    warnings: safety.warnings.map((warning) => warning.message),
    disclaimers: safety.disclaimers
  });
}

export async function finishJourney(user, id) {
  const journey = await Journey.findOne({ _id: id, user: user._id });
  if (!journey) throw notFound('Journey not found');
  journey.status = 'finished';
  await journey.save();
  return journey;
}
