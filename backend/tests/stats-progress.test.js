import { describe, it, expect } from 'vitest';
import { api, signupUser } from './helpers.js';
import { todayKey } from '../src/utils/dates.js';

describe('stats and progress', () => {
  it('upserts steps and weight and returns a weekly progress shape', async () => {
    const { cookie } = await signupUser();
    const date = todayKey();

    const steps = await api().put('/api/stats/steps').set('Cookie', cookie).send({ date, steps: 8200 });
    expect(steps.status).toBe(200);
    await api().put('/api/stats/weight').set('Cookie', cookie).send({ date, weightKg: 82.5 });

    const range = await api().get(`/api/stats?from=${date}&to=${date}`).set('Cookie', cookie);
    expect(range.body.data.steps[0].steps).toBe(8200);
    expect(range.body.data.weights[0].weightKg).toBe(82.5);

    const progress = await api().get(`/api/progress/week?date=${date}`).set('Cookie', cookie);
    expect(progress.status).toBe(200);
    expect(progress.body.data.calories.days).toHaveLength(7);
    expect(progress.body.data.steps.days).toHaveLength(7);
    expect(progress.body.data.dietHealth.score).toBeGreaterThanOrEqual(0);

    const suggestions = await api().post('/api/progress/suggestions').set('Cookie', cookie).send({ date });
    expect(suggestions.status).toBe(200);
    expect(suggestions.body.data.suggestions.length).toBeGreaterThan(0);
  });

  it('rejects invalid steps and weight', async () => {
    const { cookie } = await signupUser();
    const date = todayKey();
    expect(
      (await api().put('/api/stats/steps').set('Cookie', cookie).send({ date, steps: -1 })).status
    ).toBe(400);
    expect(
      (await api().put('/api/stats/weight').set('Cookie', cookie).send({ date, weightKg: 500 })).status
    ).toBe(400);
  });
});
