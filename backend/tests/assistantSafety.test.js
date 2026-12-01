import { describe, it, expect, vi } from 'vitest';
import { mockProvider } from '../src/llm/mock.js';
import { runAssistant } from '../src/services/assistantService.js';

const input = {
  mode: 'plan',
  goal: 'fat_loss',
  mealsPerDay: 3,
  dietPreference: 'veg',
  allergies: ['peanut'],
  cuisine: 'indian'
};

const chunk = {
  id: 'trusted:0',
  score: 0.9,
  text: 'Use regular balanced meals and a moderate protein source.',
  sourceName: 'Trusted guideline'
};

function storeWith(matches = [chunk]) {
  return { search: async () => matches };
}

function providerWith(mutate) {
  let calls = 0;
  return {
    calls: () => calls,
    provider: {
      name: 'test',
      embed: async () => [[1, 0, 0]],
      generate: async ({ user }) => {
        calls += 1;
        const output = await mockProvider.generate({ user });
        mutate?.(output, calls);
        return output;
      }
    }
  };
}

describe('assistant retrieval threshold', () => {
  it('returns a safe answer without calling the model when every chunk is below threshold', async () => {
    const generate = vi.fn();
    const provider = { name: 'test', embed: async () => [[1, 0, 0]], generate };

    const result = await runAssistant({ profile: {} }, input, {
      provider,
      vectorStore: storeWith([{ ...chunk, score: 0.2 }]),
      topK: 3,
      minScore: 0.55
    });

    expect(result.mode).toBe('answer');
    expect(result.answer).toMatch(/could not find enough trusted guideline context/i);
    expect(result.assumptions).toContain('insufficient guideline context');
    expect(result.citations).toEqual([]);
    expect(result.disclaimer).toMatch(/not medical advice/i);
    expect(result.meta.chunks).toBe(0);
    expect(result.meta.droppedByThreshold).toBe(1);
    expect(generate).not.toHaveBeenCalled();
  });
});

describe('assistant safety retries', () => {
  it('regenerates once when the first draft contains an allergen', async () => {
    const { provider, calls } = providerWith((output, attempt) => {
      if (attempt === 1) output.days[0].meals[0].items[0].name = 'Peanut chutney';
    });

    const result = await runAssistant({ profile: {} }, input, {
      provider,
      vectorStore: storeWith(),
      topK: 2,
      minScore: 0
    });

    expect(calls()).toBe(2);
    expect(result.mode).toBe('plan');
    expect(result.plan.disclaimer).toMatch(/not medical advice/i);
  });

  it('returns 502 AI_SAFETY_BLOCKED when the regenerated draft still contains an allergen', async () => {
    const { provider, calls } = providerWith((output) => {
      output.days[0].meals[0].items[0].name = 'Peanut chutney';
    });

    await expect(
      runAssistant({ profile: {} }, input, {
        provider,
        vectorStore: storeWith(),
        topK: 2,
        minScore: 0
      })
    ).rejects.toMatchObject({ code: 'AI_SAFETY_BLOCKED' });
    expect(calls()).toBe(2);
  });

  it('regenerates when a vegetarian request contains meat', async () => {
    const { provider, calls } = providerWith((output, attempt) => {
      if (attempt === 1) output.days[0].meals[0].items[0].name = 'Chicken curry';
    });

    const result = await runAssistant({ profile: {} }, input, {
      provider,
      vectorStore: storeWith(),
      topK: 2,
      minScore: 0
    });

    expect(calls()).toBe(2);
    expect(result.mode).toBe('plan');
  });
});

describe('assistant citations and answer mode', () => {
  it('passes only the system prompt and user message to the provider', async () => {
    let received;
    const provider = {
      name: 'test',
      embed: async () => [[1, 0, 0]],
      generate: async (args) => {
        received = args;
        return mockProvider.generate({ user: args.user });
      }
    };

    await runAssistant({ profile: {} }, input, {
      provider,
      vectorStore: storeWith(),
      topK: 2,
      minScore: 0
    });

    expect(Object.keys(received).sort()).toEqual(['system', 'user']);
    expect(received.system).toBeTruthy();
    expect(received.user).toContain('USER_PROFILE:');
    expect(received.user).toContain('USER_QUERY:');
    expect(received.user).toContain('RETRIEVED_CONTEXT:');
    expect(received.user.toLowerCase()).not.toContain('history');
  });

  it('replaces model citations with retrieved chunk citations', async () => {
    const { provider } = providerWith((output) => {
      output.citations = [{ source: 'Invented source', chunkId: 'invented:99' }];
    });

    const result = await runAssistant({ profile: {} }, input, {
      provider,
      vectorStore: storeWith(),
      topK: 2,
      minScore: 0
    });

    expect(result.plan.citations).toEqual([
      { source: 'Trusted guideline', chunkId: 'trusted:0' }
    ]);
  });

  it('returns answer mode with citations, warnings and disclaimer', async () => {
    const result = await runAssistant(
      { profile: { goal: 'muscle_gain', dietPreference: 'veg' } },
      { mode: 'answer', query: 'How much protein do I need?', goal: 'muscle_gain', dietPreference: 'veg' },
      {
        provider: mockProvider,
        vectorStore: storeWith(),
        topK: 2,
        minScore: 0
      }
    );

    expect(result.mode).toBe('answer');
    expect(result.answer.length).toBeGreaterThan(0);
    expect(result.citations).toEqual([{ source: 'Trusted guideline', chunkId: 'trusted:0' }]);
    expect(result.warnings).toEqual([]);
    expect(result.disclaimer).toMatch(/not medical advice/i);
  });
});
