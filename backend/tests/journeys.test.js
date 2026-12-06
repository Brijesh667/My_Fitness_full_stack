import { describe, it, expect, beforeEach } from 'vitest';
import { api, signupUser } from './helpers.js';
import { seedExerciseLibrary } from '../src/seed/exercises.js';
import { ingestDocuments } from '../src/rag/ingest.js';
import { memoryVectorStore } from '../src/rag/memoryVectorStore.js';

const baseJourney = {
  type: 'weight_loss',
  currentWeightKg: 85,
  targetWeightKg: 78,
  weeklyPace: 'moderate'
};

async function setupProfile(cookie) {
  const res = await api()
    .patch('/api/profile')
    .set('Cookie', cookie)
    .send({
      profile: {
        heightCm: 175,
        weightKg: 85,
        age: 30,
        activityLevel: 'moderately_active',
        dietPreference: 'veg',
        allergies: [],
        equipment: ['bodyweight', 'dumbbells', 'barbell', 'machines']
      }
    });
  expect(res.status).toBe(200);
}

describe('journeys', () => {
  beforeEach(async () => {
    memoryVectorStore.reset();
    await ingestDocuments();
    await seedExerciseLibrary();
  });

  it('validates unsafe targets before creating a draft', async () => {
    const { cookie } = await signupUser();
    const res = await api()
      .post('/api/journeys')
      .set('Cookie', cookie)
      .send({ ...baseJourney, targetWeightKg: 90 });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('UNSAFE_JOURNEY_INPUTS');
    expect(res.body.error.fields.blockers[0].code).toBe('TARGET_ABOVE_CURRENT');
  });

  it('creates a draft and generates a grounded plan', async () => {
    const { cookie } = await signupUser();
    await setupProfile(cookie);

    const draft = await api().post('/api/journeys').set('Cookie', cookie).send(baseJourney);
    expect(draft.status).toBe(201);
    expect(draft.body.data.journey.status).toBe('draft');
    expect(draft.body.data.journey.disclaimers.length).toBeGreaterThan(0);

    const generated = await api()
      .post('/api/journeys/generate')
      .set('Cookie', cookie)
      .send({});
    expect(generated.status).toBe(200);
    const data = generated.body.data;
    expect(data.fallback).toBeUndefined();
    expect(data.targets.calories).toBeGreaterThanOrEqual(1200);
    expect(data.dietPlan.days).toHaveLength(7);
    expect(data.dietPlan.days[0].slots).toHaveLength(4);
    expect(data.workoutPlan.days).toHaveLength(7);
    expect(data.citations.length).toBeGreaterThan(0);
    expect(data.journey.status).toBe('active');
  });

  it('returns the current active journey', async () => {
    const { cookie } = await signupUser();
    await setupProfile(cookie);
    await api().post('/api/journeys').set('Cookie', cookie).send(baseJourney);
    await api().post('/api/journeys/generate').set('Cookie', cookie).send({});
    const current = await api().get('/api/journeys/current').set('Cookie', cookie);
    expect(current.status).toBe(200);
    expect(current.body.data.journey.status).toBe('active');
    expect(current.body.data.journey.targets.calories).toBeGreaterThan(0);
  });

  it('blocks medical conditions and finishes old journeys', async () => {
    const { cookie } = await signupUser();
    await setupProfile(cookie);
    await api()
      .patch('/api/profile')
      .set('Cookie', cookie)
      .send({ profile: { medicalConditions: ['pregnancy'] } });
    const blocked = await api().post('/api/journeys').set('Cookie', cookie).send(baseJourney);
    expect(blocked.status).toBe(422);
    expect(blocked.body.error.fields.blockers[0].code).toBe('MEDICAL_BLOCK');

    await api()
      .patch('/api/profile')
      .set('Cookie', cookie)
      .send({ profile: { medicalConditions: [] } });
    const first = await api().post('/api/journeys').set('Cookie', cookie).send(baseJourney);
    const second = await api().post('/api/journeys').set('Cookie', cookie).send(baseJourney);
    expect(second.status).toBe(201);
    const current = await api().get('/api/journeys/current').set('Cookie', cookie);
    expect(current.body.data.journey._id).toBe(second.body.data.journey._id);
    expect(first.body.data.journey._id).not.toBe(second.body.data.journey._id);
  });
});
