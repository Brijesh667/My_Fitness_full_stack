import { vectorId } from './vectorStore.js';

function cosine(a, b) {
  if (!a?.length || !b?.length || a.length !== b.length) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let index = 0; index < a.length; index += 1) {
    dot += a[index] * b[index];
    normA += a[index] * a[index];
    normB += b[index] * b[index];
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Supports the Pinecone metadata filter subset used by this app:
// equality and $eq/$ne/$in.
function matchesFilter(metadata, filter) {
  if (!filter) return true;

  return Object.entries(filter).every(([key, condition]) => {
    const value = metadata?.[key];
    if (condition && typeof condition === 'object' && !Array.isArray(condition)) {
      if ('$eq' in condition) return value === condition.$eq;
      if ('$ne' in condition) return value !== condition.$ne;
      if ('$in' in condition) return condition.$in.includes(value);
      return false;
    }
    return value === condition;
  });
}

function toRecord(chunk, fallbackIndex) {
  const sourceName = String(chunk.sourceName ?? 'unknown');
  const chunkIndex = Number.isInteger(chunk.chunkIndex) ? chunk.chunkIndex : fallbackIndex;
  return {
    id: chunk.id ?? vectorId(sourceName, chunkIndex),
    embedding: Array.isArray(chunk.embedding) ? chunk.embedding : [],
    metadata: {
      sourceName,
      sourceUrl: String(chunk.sourceUrl ?? ''),
      year: Number(chunk.year) || 0,
      topic: String(chunk.topic ?? 'general'),
      dietType: String(chunk.dietType ?? 'any'),
      text: String(chunk.text ?? ''),
      chunkIndex
    }
  };
}

/**
 * Process-local vector store used by RAG_MOCK=true. It exists so tests and
 * local development never need a Pinecone key or a MongoDB vector collection.
 */
export function createMemoryVectorStore() {
  const records = new Map();

  const store = {
    name: 'memory',
    async upsert(chunks = []) {
      chunks.forEach((chunk, index) => {
        const record = toRecord(chunk, index);
        records.set(record.id, record);
      });
      return chunks.length;
    },

    async deleteBySource(sourceName) {
      let deleted = 0;
      for (const [id, record] of records) {
        if (record.metadata.sourceName === sourceName) {
          records.delete(id);
          deleted += 1;
        }
      }
      return deleted;
    },

    async removeBySource(sourceName) {
      return store.deleteBySource(sourceName);
    },

    async search(embedding, topK = 6, filter) {
      return [...records.values()]
        .filter((record) => matchesFilter(record.metadata, filter))
        .map((record) => ({
          id: record.id,
          score: cosine(embedding, record.embedding),
          text: record.metadata.text,
          sourceName: record.metadata.sourceName
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);
    },

    async count() {
      return records.size;
    },

    async countBySource(sourceName) {
      let count = 0;
      for (const record of records.values()) {
        if (record.metadata.sourceName === sourceName) count += 1;
      }
      return count;
    },

    // Test/development helpers. The production store has no equivalent.
    async get(id) {
      return records.get(id) ?? null;
    },

    all() {
      return [...records.values()];
    },

    reset() {
      records.clear();
    }
  };

  return store;
}

export const memoryVectorStore = createMemoryVectorStore();
