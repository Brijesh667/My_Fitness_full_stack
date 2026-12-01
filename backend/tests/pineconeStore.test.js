import { describe, it, expect, vi } from 'vitest';
import { createPineconeVectorStore, vectorId } from '../src/rag/vectorStore.js';

function chunk(index, overrides = {}) {
  return {
    sourceName: 'who-guidelines.txt',
    sourceUrl: 'https://example.com/who',
    year: 2025,
    topic: 'general',
    dietType: 'any',
    text: `chunk number ${index}`,
    chunkIndex: index,
    embedding: [0.1, 0.2, 0.3],
    ...overrides
  };
}

function fakeClient(index) {
  return {
    index: vi.fn(({ name }) => {
      index.indexName = name;
      return index;
    })
  };
}

describe('Pinecone vector store', () => {
  it('upserts deterministic ids in batches of 100 with metadata', async () => {
    const upsert = vi.fn(async () => {});
    const client = fakeClient({ upsert });
    const store = createPineconeVectorStore({
      client,
      indexName: 'test-index',
      namespace: 'test-ns'
    });

    const chunks = Array.from({ length: 250 }, (_, index) => chunk(index));
    const count = await store.upsert(chunks);

    expect(count).toBe(250);
    expect(client.index).toHaveBeenCalledWith({ name: 'test-index' });
    expect(upsert).toHaveBeenCalledTimes(3);
    expect(upsert.mock.calls.map(([args]) => args.records.length)).toEqual([100, 100, 50]);

    const first = upsert.mock.calls[0][0];
    expect(first.namespace).toBe('test-ns');
    expect(first.records[0].id).toBe(`${vectorId('who-guidelines.txt', 0)}`);
    expect(first.records[99].id).toBe('who-guidelines.txt:99');
    expect(first.records[0].metadata).toMatchObject({
      sourceName: 'who-guidelines.txt',
      sourceUrl: 'https://example.com/who',
      year: 2025,
      topic: 'general',
      dietType: 'any',
      text: 'chunk number 0',
      chunkIndex: 0
    });
    expect(upsert.mock.calls[2][0].records[0].id).toBe('who-guidelines.txt:200');
  });

  it('keeps ids stable when the same source is re-ingested', async () => {
    const records = new Map();
    const upsert = vi.fn(async ({ records: batch }) => {
      batch.forEach((record) => records.set(record.id, record));
    });
    const store = createPineconeVectorStore({
      client: fakeClient({ upsert }),
      indexName: 'test-index',
      namespace: 'test-ns'
    });

    await store.upsert([chunk(0), chunk(1)]);
    await store.upsert([chunk(0), chunk(1)]);

    expect(records.size).toBe(2);
    expect([...records.keys()]).toEqual(['who-guidelines.txt:0', 'who-guidelines.txt:1']);
  });

  it('retries 429 and 5xx responses before failing', async () => {
    for (const status of [429, 503]) {
      let attempts = 0;
      const upsert = vi.fn(async () => {
        attempts += 1;
        if (attempts < 3) {
          const error = new Error(`status ${status}`);
          error.status = status;
          throw error;
        }
      });
      const store = createPineconeVectorStore({
        client: fakeClient({ upsert }),
        indexName: 'test-index',
        namespace: 'test-ns',
        retry: { attempts: 3, baseMs: 0 }
      });

      await store.upsert([chunk(0)]);
      expect(attempts).toBe(3);
    }
  });

  it('queries with the topic filter and namespace, then maps metadata', async () => {
    const query = vi.fn(async () => ({
      matches: [
        {
          id: 'who-guidelines.txt:4',
          score: 0.83,
          metadata: { sourceName: 'WHO', text: 'Protein guidance', topic: 'general' }
        }
      ]
    }));
    const store = createPineconeVectorStore({
      client: fakeClient({ query }),
      indexName: 'test-index',
      namespace: 'nutrition-v1'
    });

    const results = await store.search([0.1, 0.2, 0.3], 6, {
      topic: { $in: ['fat_loss', 'general'] }
    });

    expect(query).toHaveBeenCalledWith({
      vector: [0.1, 0.2, 0.3],
      topK: 6,
      includeMetadata: true,
      includeValues: false,
      filter: { topic: { $in: ['fat_loss', 'general'] } },
      namespace: 'nutrition-v1'
    });
    expect(results).toEqual([
      {
        id: 'who-guidelines.txt:4',
        score: 0.83,
        text: 'Protein guidance',
        sourceName: 'WHO',
        metadata: { sourceName: 'WHO', text: 'Protein guidance', topic: 'general' }
      }
    ]);
  });

  it('deletes every vector for a source in its namespace', async () => {
    const deleteMany = vi.fn(async () => {});
    const store = createPineconeVectorStore({
      client: fakeClient({ deleteMany }),
      indexName: 'test-index',
      namespace: 'test-ns'
    });

    await store.deleteBySource('who-guidelines.txt');

    expect(deleteMany).toHaveBeenCalledWith({
      filter: { sourceName: { $eq: 'who-guidelines.txt' } },
      namespace: 'test-ns'
    });
  });
});
