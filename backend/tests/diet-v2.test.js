import { describe, it, expect } from 'vitest';
import { api, signupUser } from './helpers.js';
import { todayKey } from '../src/utils/dates.js';

const item = {
  name: 'Oats',
  quantity: 50,
  unit: 'g',
  calories: 190,
  proteinG: 6.5,
  carbsG: 33,
  fatG: 3.5
};

const v2Plan = {
  name: 'Journey plan',
  journeyType: 'weight_loss',
  dailyTargets: { calories: 1800, proteinG: 130, carbsG: 190, fatG: 55 },
  mealSplit: { morning: 25, afternoon: 35, evening: 30, night: 10 },
  days: [
    {
      day: 'mon',
      slots: [
        { type: 'morning', items: [item] },
        { type: 'afternoon', items: [{ ...item, name: 'Rice', calories: 300 }] }
      ]
    }
  ]
};

describe('diet v2', () => {
  it('stores slot-based plans and timestamped entries', async () => {
    const { cookie } = await signupUser();
    const plan = await api().put('/api/diet/plan').set('Cookie', cookie).send(v2Plan);
    expect(plan.status).toBe(200);
    expect(plan.body.data.plan.days[0].slots).toHaveLength(2);
    expect(plan.body.data.plan.mealSplit.morning).toBe(25);

    const date = todayKey();
    const log = await api()
      .put(`/api/diet/log?date=${date}`)
      .set('Cookie', cookie)
      .send({
        slots: [
          {
            type: 'morning',
            entries: [
              { ...item, eatenAt: `${date}T08:45:00.000Z` },
              { ...item, name: 'Chai', calories: 60, eatenAt: `${date}T07:30:00.000Z` }
            ]
          }
        ]
      });
    expect(log.status).toBe(200);
    expect(log.body.data.log.slots[0].entries[0].name).toBe('Chai');
    expect(log.body.data.log.totals.calories).toBe(250);
    expect(log.body.data.log.balance.target).toBe(1800);
    expect(log.body.data.log.balance.diff).toBe(-1550);
  });

  it('rejects entries outside the timestamp window and duplicate slots', async () => {
    const { cookie } = await signupUser();
    const date = todayKey();
    const badTime = await api()
      .put(`/api/diet/log?date=${date}`)
      .set('Cookie', cookie)
      .send({
        slots: [
          {
            type: 'morning',
            entries: [{ ...item, eatenAt: '2020-01-01T08:00:00.000Z' }]
          }
        ]
      });
    expect(badTime.status).toBe(400);

    const duplicate = await api()
      .put('/api/diet/plan')
      .set('Cookie', cookie)
      .send({
        ...v2Plan,
        days: [
          {
            day: 'mon',
            slots: [
              { type: 'morning', items: [item] },
              { type: 'morning', items: [item] }
            ]
          }
        ]
      });
    expect(duplicate.status).toBe(400);
  });
});
