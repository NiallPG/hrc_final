/**
 * ingest-lms-content.js
 * 
 * Embeds LMS communication strategy documents using OpenAI
 * and upserts them into Pinecone under a shared "lms-content" namespace.
 * 
 * Usage:
 *   node ingest-lms-content.js
 * 
 * Required env vars (in your backend/.env):
 *   OPENAI_API_KEY=your-openai-key
 *   PINECONE_API_KEY=your-pinecone-key
 *   PINECONE_INDEX_NAME=conversations    (your existing index)
 */

const { Pinecone } = require("@pinecone-database/pinecone");
const OpenAI = require("openai");
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

// --- Config ---
const LMS_NAMESPACE = "lms-content"; // separate from user conversation namespaces
const EMBEDDING_MODEL = "text-embedding-3-small"; // same model you use for conversations
const BATCH_SIZE = 10; // Pinecone upsert batch size

async function main() {
  // 1. Initialize clients
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
  const index = pinecone.index(process.env.PINECONE_INDEX_NAME);

  // 2. Load the strategy documents
  const docsPath = path.join(__dirname, "lms_strategy_documents.json");
  const documents = JSON.parse(fs.readFileSync(docsPath, "utf-8"));
  console.log(`Loaded ${documents.length} strategy documents`);

  // 3. Create embeddings for each document
  // We embed: title + content (concatenated for richer semantic representation)
  const vectors = [];

  for (const doc of documents) {
    const textToEmbed = `${doc.title}\n\n${doc.content}`;

    console.log(`Embedding: ${doc.title}...`);

    const embeddingResponse = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: textToEmbed,
    });

    const embedding = embeddingResponse.data[0].embedding;

    vectors.push({
      id: doc.id,
      values: embedding,
      metadata: {
        title: doc.title,
        category: doc.category,
        content: doc.content, // store full text in metadata for retrieval
        type: "lms-strategy",  // distinguish from user conversations
      },
    });
  }

  console.log(`\nGenerated ${vectors.length} embeddings (${vectors[0].values.length} dimensions)`);

  // 4. Upsert into Pinecone under the "lms-content" namespace
  // Batch the upserts
  for (let i = 0; i < vectors.length; i += BATCH_SIZE) {
    const batch = vectors.slice(i, i + BATCH_SIZE);
    await index.namespace(LMS_NAMESPACE).upsert({ records: batch });
    console.log(`Upserted batch ${Math.floor(i / BATCH_SIZE) + 1} (${batch.length} vectors)`);
  }

  console.log(`\n✅ Done! ${vectors.length} strategy documents indexed in Pinecone`);
  console.log(`   Namespace: "${LMS_NAMESPACE}"`);
  console.log(`   Index: "${process.env.PINECONE_INDEX_NAME}"`);

  // 5. Verify by querying
  console.log("\n--- Verification Query ---");
  const testQuery = "how to negotiate a higher salary";
  const testEmbedding = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: testQuery,
  });

  const results = await index.namespace(LMS_NAMESPACE).query({
    vector: testEmbedding.data[0].embedding,
    topK: 3,
    includeMetadata: true,
  });

  console.log(`Query: "${testQuery}"`);
  console.log("Top results:");
  for (const match of results.matches) {
    console.log(`  ${match.score.toFixed(4)} | ${match.metadata.title} [${match.metadata.category}]`);
  }
}

main().catch(console.error);