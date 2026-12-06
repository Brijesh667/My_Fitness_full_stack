import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getLlmProvider } from '../llm/index.js';
import { env } from '../config/env.js';
import { countTokens, chunkText } from './chunker.js';
import { getVectorStore } from './store.js';
import { RagSource } from '../models/RagSource.js';
import { logger } from '../utils/logger.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DOCUMENTS_DIR = path.join(HERE, 'documents');

const TOPICS = new Set([
  'fat_loss',
  'muscle_gain',
  'weight_gain',
  'maintain',
  'strength',
  'general',
  'energy_balance',
  'protein',
  'physical_activity'
]);
const DIET_TYPES = new Set(['veg', 'non_veg', 'vegan', 'any']);
const EMBED_BATCH_SIZE = 100;

function checksumOf(text, meta) {
  return crypto
    .createHash('sha256')
    .update(text)
    .update('\n')
    .update(JSON.stringify(meta))
    .digest('hex');
}

async function readMeta(dir, filename) {
  const metaPath = path.join(dir, `${path.basename(filename, path.extname(filename))}.meta.json`);
  let raw;
  try {
    raw = await fs.readFile(metaPath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(
        `Missing metadata for "${filename}". Add "${path.basename(metaPath)}" next to the document.`
      );
    }
    throw error;
  }

  let meta;
  try {
    meta = JSON.parse(raw);
  } catch {
    throw new Error(`Metadata file "${metaPath}" is not valid JSON.`);
  }

  const missing = ['sourceName', 'sourceUrl', 'year', 'topic', 'dietType'].filter(
    (key) => meta[key] === undefined || meta[key] === ''
  );
  if (meta.license === undefined && meta.licenseNote === undefined) missing.push('license');
  if (missing.length) {
    throw new Error(`Metadata for "${filename}" is missing: ${missing.join(', ')}.`);
  }
  if (!TOPICS.has(meta.topic)) {
    throw new Error(`Metadata for "${filename}" has unsupported topic "${meta.topic}".`);
  }
  if (!DIET_TYPES.has(meta.dietType)) {
    throw new Error(`Metadata for "${filename}" has unsupported dietType "${meta.dietType}".`);
  }
  const year = Number(meta.year);
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    throw new Error(`Metadata for "${filename}" needs a four-digit year.`);
  }

  return {
    sourceName: String(meta.sourceName).trim(),
    sourceUrl: String(meta.sourceUrl).trim(),
    year,
    topic: meta.topic,
    dietType: meta.dietType,
    license: String(meta.license ?? meta.licenseNote).trim()
  };
}

async function embedAll(provider, pieces) {
  const embeddings = [];
  for (let start = 0; start < pieces.length; start += EMBED_BATCH_SIZE) {
    const batch = pieces.slice(start, start + EMBED_BATCH_SIZE);
    const vectors = await provider.embed(batch, { taskType: 'RETRIEVAL_DOCUMENT' });
    if (!Array.isArray(vectors) || vectors.length !== batch.length) {
      throw new Error('Embedding provider returned an unexpected number of vectors.');
    }
    embeddings.push(...vectors);
  }
  return embeddings;
}

/**
 * Chunk and embed every .txt document in the knowledge-base folder.
 * A sibling <name>.meta.json is mandatory for each document.
 */
export async function ingestDocuments({
  dir = DOCUMENTS_DIR,
  provider = getLlmProvider(),
  store = getVectorStore(),
  sources = RagSource,
  force = false
} = {}) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === '.txt')
    .map((entry) => entry.name)
    .sort();

  const results = [];
  let total = 0;
  let skipped = 0;

  for (const filename of files) {
    const fullPath = path.join(dir, filename);
    const text = await fs.readFile(fullPath, 'utf8');
    const meta = await readMeta(dir, filename);
    const checksum = checksumOf(text, meta);
    const dimensions = env.EMBEDDING_DIMENSIONS;
    const model = provider.embeddingModel ?? env.EMBEDDING_MODEL;
    const namespace = store.namespace ?? 'mock';

    // Checksums avoid re-embedding unchanged sources. A process-local store is
    // also checked for the source's chunks, because it is rebuilt on restart.
    const canSkip = !force;
    if (canSkip) {
      const existing = await sources.findOne({
        sourceName: meta.sourceName,
        namespace
      });
      const storeHasChunks =
        typeof store.countBySource !== 'function' ||
        (await store.countBySource(meta.sourceName)) === existing?.chunks;
      if (
        existing &&
        existing.checksum === checksum &&
        existing.embeddingModel === model &&
        existing.dimensions === dimensions &&
        storeHasChunks
      ) {
        skipped += 1;
        results.push({ sourceName: meta.sourceName, chunks: existing.chunks, skipped: true });
        logger.info(
          { sourceName: meta.sourceName, chunks: existing.chunks, skipped: true },
          'rag source unchanged'
        );
        continue;
      }
    }

    const pieces = chunkText(text, { maxTokens: 500, overlap: 80 });
    const embeddings = await embedAll(provider, pieces);

    // Replace only after embedding succeeds, so a provider failure never
    // removes the previous copy from the index.
    await store.deleteBySource(meta.sourceName);
    const count = await store.upsert(
      pieces.map((piece, chunkIndex) => ({
        sourceName: meta.sourceName,
        sourceUrl: meta.sourceUrl,
        year: meta.year,
        topic: meta.topic,
        dietType: meta.dietType,
        text: piece,
        chunkIndex,
        tokenCount: countTokens(piece),
        embedding: embeddings[chunkIndex]
      }))
    );

    await sources.findOneAndUpdate(
      { sourceName: meta.sourceName, namespace },
      {
        $set: {
          checksum,
          embeddingModel: model,
          dimensions,
          chunks: count,
          ingestedAt: new Date()
        }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    total += count;
    results.push({ sourceName: meta.sourceName, chunks: count, skipped: false });
    logger.info(
      { sourceName: meta.sourceName, chunks: count, topic: meta.topic, skipped: false },
      'rag source ingested'
    );
  }

  logger.info({ sources: results, total, skipped }, 'rag documents ingested');
  return { total, skipped, sources: results };
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const { connectDatabase, disconnectDatabase } = await import('../config/db.js');
  try {
    await connectDatabase();
    await ingestDocuments();
  } catch (error) {
    logger.error({ err: error }, 'rag ingestion failed');
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}
