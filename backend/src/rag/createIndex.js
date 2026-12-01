import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pinecone } from '@pinecone-database/pinecone';

const DIMENSION = Number(process.env.EMBEDDING_DIMENSIONS || 768);
const INDEX_NAME = process.env.PINECONE_INDEX || 'myfitness-rag';
const CLOUD = process.env.PINECONE_CLOUD || 'aws';
const REGION = process.env.PINECONE_REGION || 'us-east-1';

function assertConfig() {
  const apiKey = process.env.PINECONE_API_KEY;
  if (!apiKey || apiKey.startsWith('dummy')) {
    throw new Error('Set PINECONE_API_KEY before creating an index.');
  }
  if (!Number.isInteger(DIMENSION) || DIMENSION < 1 || DIMENSION > 20000) {
    throw new Error('EMBEDDING_DIMENSIONS must be a positive integer.');
  }
}

function vectorFieldOf(index) {
  return index?.schema?.fields?._values ?? index?.schema?.fields?.values ?? null;
}

async function main() {
  assertConfig();
  const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });

  const list = await pc.indexes.list();
  const indexes = list.indexes ?? [];
  const existing = indexes.find((index) => index.name === INDEX_NAME);

  if (existing) {
    const index = await pc.indexes.describe(INDEX_NAME);
    const vectorField = vectorFieldOf(index);
    if (vectorField?.dimension && vectorField.dimension !== DIMENSION) {
      throw new Error(
        `Index "${INDEX_NAME}" has dimension ${vectorField.dimension}, expected ${DIMENSION}. ` +
          'Use a new index name and namespace when changing embedding models/dimensions.'
      );
    }
    if (vectorField?.metric && vectorField.metric !== 'cosine') {
      throw new Error(`Index "${INDEX_NAME}" uses metric ${vectorField.metric}, expected cosine.`);
    }
    console.log(`Pinecone index "${INDEX_NAME}" already exists (${DIMENSION} dims, cosine).`);
    return;
  }

  await pc.indexes.create({
    name: INDEX_NAME,
    schema: {
      fields: {
        _values: { type: 'dense_vector', dimension: DIMENSION, metric: 'cosine' }
      }
    },
    deployment: { deploymentType: 'managed', cloud: CLOUD, region: REGION },
    waitUntilReady: true
  });

  console.log(
    `Created Pinecone index "${INDEX_NAME}" (${DIMENSION} dims, cosine) in ${CLOUD}/${REGION}.`
  );
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  main().catch((error) => {
    console.error(`Pinecone index setup failed: ${error.message}`);
    process.exitCode = 1;
  });
}

export { main as createPineconeIndex };
