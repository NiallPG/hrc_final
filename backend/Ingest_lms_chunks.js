/**
 * Ingest_lms_chunks.js
 *
 * Embeds the chunked LMS communication strategy library and upserts it into
 * Pinecone under the shared "lms-content" namespace. Replaces the old
 * monolithic Ingest_lms_content.js, which embedded one vector per full
 * strategy doc — this script embeds one vector per sub-chunk so retrieval
 * can return precisely the relevant paragraph instead of the whole framework.
 *
 * Source data: ./Lms_strategy_chunks.json
 * Each record must have: id, title, category, content, plus the optional
 * metadata fields used by getCoachingContext callers in vectorService.ts.
 *
 * Usage:
 *   node Ingest_lms_chunks.js                # purge old chunks then upsert
 *   node Ingest_lms_chunks.js --dry-run      # embed + log, no upsert/purge
 *   node Ingest_lms_chunks.js --no-purge     # upsert without deleting old records
 *   node Ingest_lms_chunks.js --skip-verify  # skip the post-upsert sample queries
 *
 * Required env vars (in backend/.env):
 *   OPENAI_API_KEY=...
 *   PINECONE_API_KEY=...
 *   PINECONE_INDEX_NAME=conversations
 */

const { Pinecone } = require("@pinecone-database/pinecone");
const OpenAI = require("openai");
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

// --- Config ---------------------------------------------------------------
const LMS_NAMESPACE = "lms-content";
const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIMENSION = 1536;
const PINECONE_UPSERT_BATCH = 50;        // safe under Pinecone's per-call limits
const EMBED_CONCURRENCY = 5;             // small concurrency to stay under per-min RPM
const CHUNKS_FILE = "Lms_strategy_chunks.json";

// --- CLI flags ------------------------------------------------------------
const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");
const NO_PURGE = args.has("--no-purge");
const SKIP_VERIFY = args.has("--skip-verify");

// --- Helpers --------------------------------------------------------------
const log = (...m) => console.log(...m);
const warn = (...m) => console.warn(...m);
const die = (msg) => {
  console.error(`✗ ${msg}`);
  process.exit(1);
};

const requireEnv = (name) => {
  const v = process.env[name];
  if (!v) die(`Missing required env var: ${name}`);
  return v;
};

/** Build the text we send to the embedding model. Title is included so
 *  framework name + sub-topic are part of the vector signal, not just metadata. */
const embedInputFor = (chunk) => `${chunk.title}\n\n${chunk.content}`;

/** Process an array with a fixed concurrency limit. */
async function mapWithConcurrency(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const idx = i++;
      if (idx >= items.length) return;
      out[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return out;
}

// --- Validation -----------------------------------------------------------
function validateChunks(chunks) {
  const errors = [];
  const ids = new Set();

  chunks.forEach((c, i) => {
    if (!c || typeof c !== "object") {
      errors.push(`#${i}: not an object`);
      return;
    }
    if (typeof c.id !== "string" || !c.id) errors.push(`#${i}: missing id`);
    if (typeof c.title !== "string" || !c.title) errors.push(`#${i} (${c.id}): missing title`);
    if (typeof c.category !== "string" || !c.category) errors.push(`#${i} (${c.id}): missing category`);
    if (typeof c.content !== "string" || !c.content) errors.push(`#${i} (${c.id}): missing content`);

    if (c.id) {
      if (ids.has(c.id)) errors.push(`#${i}: duplicate id ${c.id}`);
      ids.add(c.id);
    }

    // Pinecone metadata cap is 40 KB per vector. Keep us well below that.
    const metaApprox = JSON.stringify({
      title: c.title,
      category: c.category,
      content: c.content,
      framework: c.framework,
      parent_id: c.parent_id,
      parent_title: c.parent_title,
      sub_topic: c.sub_topic,
      intent: c.intent,
      chunk_index: c.chunk_index,
      chunk_count: c.chunk_count,
      type: "lms-strategy",
    }).length;
    if (metaApprox > 35_000) {
      errors.push(`#${i} (${c.id}): metadata too large (${metaApprox} bytes)`);
    }

    // Sanity: chunks shouldn't be huge — the whole point is to keep them small.
    if (c.content.length > 1500) {
      warn(`  ⚠ ${c.id} content is ${c.content.length} chars; consider splitting further`);
    }
  });

  if (errors.length) {
    errors.forEach((e) => console.error(`  ✗ ${e}`));
    die(`Validation failed with ${errors.length} error(s)`);
  }
}

// --- Main -----------------------------------------------------------------
async function main() {
  requireEnv("OPENAI_API_KEY");
  requireEnv("PINECONE_API_KEY");
  const indexName = requireEnv("PINECONE_INDEX_NAME");

  // 1. Load + validate chunks
  const chunksPath = path.join(__dirname, CHUNKS_FILE);
  if (!fs.existsSync(chunksPath)) die(`Could not find ${chunksPath}`);
  const chunks = JSON.parse(fs.readFileSync(chunksPath, "utf-8"));
  if (!Array.isArray(chunks) || chunks.length === 0) {
    die(`${CHUNKS_FILE} did not contain a non-empty array`);
  }

  log(`Loaded ${chunks.length} chunks from ${CHUNKS_FILE}`);
  validateChunks(chunks);

  // Quick parent-coverage report (should be 10 source strategies)
  const parents = new Map();
  for (const c of chunks) {
    const pid = c.parent_id || c.id;
    parents.set(pid, (parents.get(pid) || 0) + 1);
  }
  log(`Parents covered: ${parents.size}`);
  for (const [pid, n] of parents) log(`  • ${pid}: ${n} chunk(s)`);

  // 2. Init clients
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
  const index = pinecone.index(indexName);
  const ns = index.namespace(LMS_NAMESPACE);

  // 3. Embed (in parallel with bounded concurrency)
  log(`\nEmbedding ${chunks.length} chunks with ${EMBEDDING_MODEL} (concurrency=${EMBED_CONCURRENCY})…`);
  const vectors = await mapWithConcurrency(chunks, EMBED_CONCURRENCY, async (chunk) => {
    const res = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: embedInputFor(chunk),
    });
    const values = res.data[0]?.embedding;
    if (!values || values.length !== EMBEDDING_DIMENSION) {
      die(`Bad embedding for ${chunk.id} (got length ${values?.length})`);
    }
    return {
      id: chunk.id,
      values,
      metadata: {
        // Fields read by vectorService.getCoachingContext — keep these names.
        title: chunk.title,
        category: chunk.category,
        content: chunk.content,
        type: "lms-strategy",
        // New fields for filtering / dedup-by-parent / future analytics.
        framework: chunk.framework ?? "",
        parent_id: chunk.parent_id ?? chunk.id,
        parent_title: chunk.parent_title ?? chunk.title,
        sub_topic: chunk.sub_topic ?? "",
        intent: chunk.intent ?? "",
        chunk_index: typeof chunk.chunk_index === "number" ? chunk.chunk_index : 0,
        chunk_count: typeof chunk.chunk_count === "number" ? chunk.chunk_count : 1,
      },
    };
  });
  log(`✓ Generated ${vectors.length} embeddings (dim=${vectors[0].values.length})`);

  if (DRY_RUN) {
    log("\n--dry-run: skipping purge + upsert. Sample vector:");
    log({
      id: vectors[0].id,
      metadata: vectors[0].metadata,
      values_preview: vectors[0].values.slice(0, 4),
    });
    return;
  }

  // 4. Purge old strategy-* records so we don't double-index.
  //    Pinecone serverless rejects deleteMany(ids) if any ID is unresolvable,
  //    so we delete IDs one at a time and tolerate 404s.
  if (!NO_PURGE) {
    log("\nPurging existing strategy-* records in lms-content namespace…");
    const oldIds = new Set();
    // Old monolithic doc set (strategy-001 .. strategy-010)
    for (let n = 1; n <= 10; n++) {
      oldIds.add(`strategy-${String(n).padStart(3, "0")}`);
    }
    // Also clear any chunk IDs we're about to overwrite, so chunk_count
    // changes between runs don't leave orphans.
    for (const v of vectors) oldIds.add(v.id);

    let deleted = 0;
    let missing = 0;
    for (const id of oldIds) {
      try {
        await ns.deleteOne(id);
        deleted++;
      } catch (err) {
        const msg = (err && err.message) || String(err);
        if (/not found|404/i.test(msg)) {
          missing++;
        } else {
          warn(`  ⚠ delete ${id}: ${msg}`);
        }
      }
    }
    log(`✓ Purge complete: ${deleted} deleted, ${missing} not present (of ${oldIds.size} candidates)`);
  } else {
    log("\n--no-purge: skipping deletion of existing records");
  }

  // 5. Upsert in batches
  log(`\nUpserting ${vectors.length} vectors in batches of ${PINECONE_UPSERT_BATCH}…`);
  for (let i = 0; i < vectors.length; i += PINECONE_UPSERT_BATCH) {
    const batch = vectors.slice(i, i + PINECONE_UPSERT_BATCH);
    await ns.upsert({ records: batch });
    log(`  ✓ batch ${Math.floor(i / PINECONE_UPSERT_BATCH) + 1} (${batch.length})`);
  }
  log(`\n✅ Indexed ${vectors.length} chunks in namespace "${LMS_NAMESPACE}" of "${indexName}"`);

  // 6. Verification queries — sanity-check that retrieval is now more granular
  if (SKIP_VERIFY) return;

  const probes = [
    "how should I open a conversation about asking for a raise",
    "what do I say when someone is yelling at me in a meeting",
    "how to give feedback about an interruption",
    "i need to set a boundary with a coworker",
  ];

  log("\n--- Verification queries (top 5 each) ---");
  for (const q of probes) {
    const er = await openai.embeddings.create({ model: EMBEDDING_MODEL, input: q });
    const r = await ns.query({
      vector: er.data[0].embedding,
      topK: 5,
      includeMetadata: true,
    });
    log(`\nQ: "${q}"`);
    for (const m of r.matches || []) {
      const t = m.metadata?.title;
      const fw = m.metadata?.framework;
      log(`  ${m.score.toFixed(4)}  [${fw}]  ${t}`);
    }
  }
}

main().catch((err) => {
  console.error("Ingest failed:", err);
  process.exit(1);
});
