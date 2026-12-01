import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { ingestDocuments } from '../src/rag/ingest.js';
import { mockProvider } from '../src/llm/mock.js';
import { RagSource } from '../src/models/RagSource.js';

const tempDirs = [];

async function tempDir() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'myfitness-rag-'));
  tempDirs.push(dir);
  return dir;
}

function meta(overrides = {}) {
  return {
    sourceName: 'Test source',
    sourceUrl: 'https://example.com/test',
    year: 2026,
    topic: 'general',
    dietType: 'any',
    license: 'Test content',
    ...overrides
  };
}

function fakeStore() {
  let upserts = 0;
  return {
    name: 'pinecone',
    namespace: 'test-ns',
    upserts: () => upserts,
    async deleteBySource() {
      return 1;
    },
    async upsert(chunks) {
      upserts += 1;
      return chunks.length;
    }
  };
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

describe('RAG ingestion', () => {
  it('fails clearly when a document has no meta.json', async () => {
    const dir = await tempDir();
    await fs.writeFile(path.join(dir, 'lonely.txt'), 'Some guidance.');

    await expect(
      ingestDocuments({ dir, provider: mockProvider, store: fakeStore() })
    ).rejects.toThrow(/Missing metadata for "lonely.txt"/);
  });

  it('fails clearly when metadata is missing a required field', async () => {
    const dir = await tempDir();
    await fs.writeFile(path.join(dir, 'broken.txt'), 'Some guidance.');
    await fs.writeFile(path.join(dir, 'broken.meta.json'), JSON.stringify(meta({ sourceUrl: '' })));

    await expect(
      ingestDocuments({ dir, provider: mockProvider, store: fakeStore() })
    ).rejects.toThrow(/sourceUrl/);
  });

  it('skips an unchanged source using the rag_sources checksum', async () => {
    const dir = await tempDir();
    await fs.writeFile(path.join(dir, 'protein.txt'), 'Protein supports muscle repair.');
    await fs.writeFile(path.join(dir, 'protein.meta.json'), JSON.stringify(meta()));

    const store = fakeStore();
    const first = await ingestDocuments({ dir, provider: mockProvider, store });
    expect(first.total).toBe(1);
    expect(first.skipped).toBe(0);
    expect(store.upserts()).toBe(1);

    const second = await ingestDocuments({ dir, provider: mockProvider, store });
    expect(second.skipped).toBe(1);
    expect(second.sources[0]).toMatchObject({ sourceName: 'Test source', skipped: true });
    expect(store.upserts()).toBe(1);

    const source = await RagSource.findOne({ sourceName: 'Test source', namespace: 'test-ns' });
    expect(source.checksum).toHaveLength(64);
    expect(source.chunks).toBe(1);
  });

  it('re-ingests when metadata content changes', async () => {
    const dir = await tempDir();
    await fs.writeFile(path.join(dir, 'protein.txt'), 'Protein supports muscle repair.');
    await fs.writeFile(path.join(dir, 'protein.meta.json'), JSON.stringify(meta()));

    const store = fakeStore();
    await ingestDocuments({ dir, provider: mockProvider, store });

    await fs.writeFile(
      path.join(dir, 'protein.meta.json'),
      JSON.stringify(meta({ topic: 'muscle_gain' }))
    );
    const second = await ingestDocuments({ dir, provider: mockProvider, store });

    expect(second.skipped).toBe(0);
    expect(store.upserts()).toBe(2);
  });
});
