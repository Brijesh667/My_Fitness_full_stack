import { describe, it, expect, vi } from 'vitest';
import { createOpenCodeProvider } from '../src/llm/opencode.js';

const baseOptions = {
  apiKey: 'oc_sk_test',
  baseUrl: 'https://opencode.ai/inference/go/openai/v1',
  model: 'deepseek-v4.1-flash',
  embeddingModel: 'text-embedding-3-small',
  dimensions: 768,
  sessionId: 'ses_test_session',
  timeoutMs: 5000
};

function response(body, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    json: async () => body,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body))
  };
}

describe('OpenCode Go provider', () => {
  it('requests embeddings with the configured model and 768 dimensions', async () => {
    const fetchImpl = vi.fn(async () =>
      response({
        data: [
          { index: 1, embedding: [0, 1] },
          { index: 0, embedding: [1, 0] }
        ]
      })
    );
    const provider = createOpenCodeProvider({ ...baseOptions, fetchImpl });

    const vectors = await provider.embed(['first', 'second'], { taskType: 'RETRIEVAL_QUERY' });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://opencode.ai/inference/go/openai/v1/embeddings');
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe('Bearer oc_sk_test');
    expect(init.headers['User-Agent']).toBe('myfitness-assistant/1.0');
    expect(JSON.parse(init.body)).toEqual({
      model: 'text-embedding-3-small',
      input: ['first', 'second'],
      dimensions: 768,
      encoding_format: 'float'
    });
    expect(vectors).toEqual([
      [1, 0],
      [0, 1]
    ]);
  });

  it('uses chat completions with JSON mode and returns parsed JSON', async () => {
    const fetchImpl = vi.fn(async () =>
      response({ choices: [{ message: { content: '{"answer":"safe"}' } }] })
    );
    const provider = createOpenCodeProvider({ ...baseOptions, fetchImpl });

    const result = await provider.generate({ system: 'rules', user: 'question' });

    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://opencode.ai/inference/go/openai/v1/chat/completions');
    expect(init.headers['x-opencode-session']).toBe('ses_test_session');
    expect(JSON.parse(init.body)).toMatchObject({
      model: 'deepseek-v4.1-flash',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'rules' },
        { role: 'user', content: 'question' }
      ]
    });
    expect(result).toEqual({ answer: 'safe' });
  });

  it('reports provider errors without leaking the request body', async () => {
    const fetchImpl = vi.fn(async () => response('rate limited', { ok: false, status: 429 }));
    const provider = createOpenCodeProvider({ ...baseOptions, fetchImpl });

    await expect(provider.embed(['text'])).rejects.toMatchObject({
      status: 502,
      code: 'AI_PROVIDER_ERROR',
      message: 'OpenCode Go request failed (429)'
    });
  });

  it('refuses to call the API without real configuration', async () => {
    const fetchImpl = vi.fn();
    const provider = createOpenCodeProvider({
      ...baseOptions,
      apiKey: 'dummy_llm_api_key',
      model: 'set_me_later',
      fetchImpl
    });

    await expect(provider.embed(['text'])).rejects.toMatchObject({
      code: 'LLM_NOT_CONFIGURED'
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
