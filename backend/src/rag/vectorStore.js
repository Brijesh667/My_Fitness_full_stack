import { Pinecone } from '@pinecone-database/pinecone';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

// Pinecone stores metadata alongside every vector (40 KB limit per vector).
// 500-word chunks are well under this, but keep a hard cap for safety.
export const MAX_METADATA_TEXT = 8000;
export const UPSERT_BATCH_SIZE = 100;
const MAX_ATTEMPTS = 4;
const BASE_RETRY_MS = 250;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function vectorId(sourceName, chunkIndex) {
  return `${sourceName}:${chunkIndex}`;
}

function isRetryable(error) {
  const status =
    error?.status ?? error?.statusCode ?? error?.response?.status ?? error?.cause?.status;
  if (status === 429 || (typeof status === 'number' && status >= 500)) return true;
  return /429|too many requests|rate limit|server error|service unavailable/i.test(
    String(error?.message ?? '')
  );
}

async function withRetry(operation, { attempts = MAX_ATTEMPTS, baseMs = BASE_RETRY_MS } = {}) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (!isRetryable(error) || attempt === attempts - 1) throw error;
      await sleep(baseMs * 2 ** attempt);
    }
  }
  throw lastError;
}

function toRecord(chunk, fallbackIndex) {
  const sourceName = String(chunk.sourceName ?? 'unknown');
  const chunkIndex = Number.isInteger(chunk.chunkIndex) ? chunk.chunkIndex : fallbackIndex;
  const text = String(chunk.text ?? '').slice(0, MAX_METADATA_TEXT);
  if (!Array.isArray(chunk.embedding) || chunk.embedding.length === 0) {
    throw new AppError(500, 'RAG_INVALID_CHUNK', `Chunk ${sourceName}:${chunkIndex} has no embedding.`);
  }

  return {
    id: chunk.id ?? vectorId(sourceName, chunkIndex),
    values: chunk.embedding,
    metadata: {
      sourceName,
      sourceUrl: String(chunk.sourceUrl ?? ''),
      year: Number(chunk.year) || 0,
      topic: String(chunk.topic ?? 'general'),
      dietType: String(chunk.dietType ?? 'any'),
      text,
      chunkIndex
    }
  };
}

function assertConfigured(apiKey) {
  if (!apiKey || apiKey.startsWith('dummy')) {
    throw new AppError(
      500,
      'VECTOR_STORE_NOT_CONFIGURED',
      'Set PINECONE_API_KEY and PINECONE_INDEX, or keep RAG_MOCK=true.'
    );
  }
}

function toSearchResult(match) {
  const metadata = match.metadata ?? {};
  return {
    id: match.id,
    score: Number(match.score ?? 0),
    text: String(metadata.text ?? ''),
    sourceName: String(metadata.sourceName ?? 'knowledge base'),
    metadata
  };
}

/**
 * Pinecone serverless vector store.
 *
 * The returned object keeps the existing search(embedding, topK, filter)
 * contract and adds deterministic-id upserts plus metadata-filter deletes.
 */
export function createPineconeVectorStore({
  client,
  indexName = env.PINECONE_INDEX,
  namespace = env.PINECONE_NAMESPACE,
  retry = {}
} = {}) {
  let pinecone = client ?? null;
  let index = null;

  function getIndex() {
    if (index) return index;
    if (!pinecone) {
      assertConfigured(env.PINECONE_API_KEY);
      pinecone = new Pinecone({ apiKey: env.PINECONE_API_KEY });
    }
    index = pinecone.index({ name: indexName });
    return index;
  }

  async function upsert(chunks = []) {
    if (chunks.length === 0) return 0;
    const records = chunks.map(toRecord);
    const target = getIndex();

    for (let start = 0; start < records.length; start += UPSERT_BATCH_SIZE) {
      const batch = records.slice(start, start + UPSERT_BATCH_SIZE);
      await withRetry(() => target.upsert({ records: batch, namespace }), retry);
    }

    return records.length;
  }

  async function deleteBySource(sourceName) {
    if (!sourceName) return 0;
    const target = getIndex();
    try {
      await withRetry(
        () => target.deleteMany({ filter: { sourceName: { $eq: sourceName } }, namespace }),
        retry
      );
      return 1;
    } catch {
      // Older Pinecone plans do not support deleting by metadata filter.
      // Fall back to listing vector ids by their deterministic prefix.
      let paginationToken;
      let deletedBatches = 0;
      do {
        const page = await withRetry(
          () => target.listPaginated({ prefix: `${sourceName}:`, paginationToken, namespace }),
          retry
        );
        const ids = (page.vectors ?? []).map((vector) => vector.id).filter(Boolean);
        if (ids.length > 0) {
          await withRetry(() => target.deleteMany({ ids, namespace }), retry);
          deletedBatches += 1;
        }
        paginationToken = page.pagination?.next;
      } while (paginationToken);
      return deletedBatches;
    }
  }

  async function search(embedding, topK = 6, filter) {
    if (!Array.isArray(embedding) || embedding.length === 0) return [];
    const response = await withRetry(
      () =>
        getIndex().query({
          vector: embedding,
          topK,
          includeMetadata: true,
          includeValues: false,
          ...(filter ? { filter } : {}),
          namespace
        }),
      retry
    );

    return (response.matches ?? []).map(toSearchResult);
  }

  async function count() {
    const stats = await withRetry(() => getIndex().describeIndexStats(), retry);
    return stats.namespaces?.[namespace]?.recordCount ?? stats.totalRecordCount ?? 0;
  }

  return {
    name: 'pinecone',
    namespace,
    indexName,
    upsert,
    deleteBySource,
    removeBySource: deleteBySource,
    search,
    count
  };
}

export const vectorStore = createPineconeVectorStore();
