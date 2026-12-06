import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createJourney,
  finishJourney,
  getCurrentJourney,
  listJourneys,
  serialiseJourney
} from '../services/journeyService.js';
import { generateJourneyPlan } from '../services/journeyGenerationService.js';

export const listHandler = asyncHandler(async (req, res) => {
  const journeys = await listJourneys(req.user);
  res.json({ success: true, data: { journeys: journeys.map(serialiseJourney) } });
});

export const currentHandler = asyncHandler(async (req, res) => {
  const journey = await getCurrentJourney(req.user);
  res.json({ success: true, data: { journey: serialiseJourney(journey) } });
});

export const createHandler = asyncHandler(async (req, res) => {
  const journey = await createJourney(req.user, req.body);
  res.status(201).json({ success: true, data: { journey: serialiseJourney(journey) } });
});

export const finishHandler = asyncHandler(async (req, res) => {
  const journey = await finishJourney(req.user, req.params.id);
  res.json({ success: true, data: { journey: serialiseJourney(journey) } });
});

export const generateHandler = asyncHandler(async (req, res) => {
  const journey = await generateJourneyPlan(req.user);
  res.json({ success: true, data: journey });
});
