import { env } from '../config/env.js';
import { memoryVectorStore } from './memoryVectorStore.js';
import { vectorStore as pineconeStore } from './vectorStore.js';

/**
 * Select the vector backend once at the call site so tests and local
 * development use the deterministic in-memory store when RAG_MOCK=true.
 */
export function getVectorStore() {
  return env.RAG_MOCK || env.LLM_PROVIDER === 'mock' ? memoryVectorStore : pineconeStore;
}

export { memoryVectorStore, pineconeStore };
