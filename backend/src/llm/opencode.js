import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';
import { parseJsonText } from './parse.js';

const DEFAULT_USER_AGENT = 'myfitness-assistant/1.0';

function assertConfigured(config) {
  if (
    !config.apiKey ||
    config.apiKey.startsWith('dummy') ||
    config.model === 'set_me_later' ||
    config.embeddingModel === 'set_me_later'
  ) {
    throw new AppError(
      500,
      'LLM_NOT_CONFIGURED',
      'Set LLM_API_KEY, LLM_MODEL and EMBEDDING_MODEL, or keep RAG_MOCK=true.'
    );
  }
}

function baseUrlOf(config) {
  return String(config.baseUrl).replace(/\/+$/, '');
}

async function request(path, body, config, extraHeaders = {}) {
  assertConfigured(config);

  let response;
  try {
    response = await config.fetchImpl(`${baseUrlOf(config)}/${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
        'User-Agent': config.userAgent,
        ...extraHeaders
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(config.timeoutMs)
    });
  } catch (error) {
    const timedOut = error.name === 'TimeoutError' || error.name === 'AbortError';
    throw new AppError(
      502,
      'AI_PROVIDER_ERROR',
      timedOut
        ? 'OpenCode Go took too long to respond. Please try again.'
        : 'OpenCode Go could not be reached. Please try again.'
    );
  }

  if (!response.ok) {
    const detail = await response.text();
    throw new AppError(
      502,
      'AI_PROVIDER_ERROR',
      `OpenCode Go request failed (${response.status})`,
      { provider: detail.slice(0, 300) }
    );
  }

  return response.json();
}

/**
 * OpenCode Go exposes an OpenAI-compatible API. Both Gemini-style providers
 * and OpenAI SDK clients can call the same endpoint family.
 *
 * Embeddings must use the same model and dimension at ingestion and query time.
 */
export function createOpenCodeProvider(options = {}) {
  const config = {
    apiKey: options.apiKey ?? env.LLM_API_KEY,
    baseUrl: options.baseUrl ?? env.OPENCODE_BASE_URL,
    model: options.model ?? env.LLM_MODEL,
    embeddingModel: options.embeddingModel ?? env.EMBEDDING_MODEL,
    dimensions: options.dimensions ?? env.EMBEDDING_DIMENSIONS,
    sessionId: options.sessionId ?? env.OPENCODE_SESSION_ID,
    timeoutMs: options.timeoutMs ?? env.LLM_TIMEOUT_MS,
    fetchImpl: options.fetchImpl ?? fetch,
    userAgent: options.userAgent ?? DEFAULT_USER_AGENT
  };

  return {
    name: 'opencode',
    model: config.model,
    embeddingModel: config.embeddingModel,
    dimensions: config.dimensions,

    async embed(texts) {
      const data = await request(
        'embeddings',
        {
          model: config.embeddingModel,
          input: texts,
          dimensions: config.dimensions,
          encoding_format: 'float'
        },
        config
      );

      return (data.data ?? [])
        .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
        .map((entry) => entry.embedding ?? []);
    },

    async generate({ system, user }) {
      const data = await request(
        'chat/completions',
        {
          model: config.model,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user }
          ]
        },
        config,
        { 'x-opencode-session': config.sessionId }
      );

      const content = data.choices?.[0]?.message?.content;
      const text = Array.isArray(content)
        ? content.map((part) => part?.text ?? part?.content ?? '').join('')
        : content ?? '';
      const parsed = parseJsonText(text);
      if (!parsed) {
        throw new AppError(
          502,
          'AI_PROVIDER_ERROR',
          'OpenCode Go returned a response that was not JSON'
        );
      }
      return parsed;
    }
  };
}

export const opencodeProvider = createOpenCodeProvider();
