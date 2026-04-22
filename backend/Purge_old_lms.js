/**
 * Purge_old_lms.js
 *
 * One-shot cleanup: removes the 10 monolithic strategy-001..010 records
 * from the lms-content namespace, leaving the new chunked ids
 * (strategy-XXX-NN) untouched.
 *
 * Bypasses the @pinecone-database/pinecone v7 SDK (whose deleteOne/deleteMany
 * validators reject our string ids in some configurations) and calls the
 * Pinecone REST API directly via Node 18+ built-in fetch.
 *
 * Usage:
 *   node Purge_old_lms.js
 */

const { Pinecone } = require("@pinecone-database/pinecone");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const NAMESPACE = "lms-content";

async function main() {
  const apiKey = process.env.PINECONE_API_KEY;
  const indexName = process.env.PINECONE_INDEX_NAME;
  if (!apiKey) throw new Error("PINECONE_API_KEY is not set");
  if (!indexName) throw new Error("PINECONE_INDEX_NAME is not set");

  // 1. Resolve the index host. describeIndex returns { host, ... }.
  const pc = new Pinecone({ apiKey });
  const desc = await pc.describeIndex(indexName);
  const host = desc.host;
  if (!host) throw new Error(`Could not resolve host for index "${indexName}"`);
  console.log(`Index "${indexName}" host: ${host}`);

  // 2. Build the list of ids to remove (only the 10 old monolithic records).
  const ids = [];
  for (let n = 1; n <= 10; n++) {
    ids.push(`strategy-${String(n).padStart(3, "0")}`);
  }
  console.log(`Will delete: ${ids.join(", ")}`);

  // 3. Call POST https://<host>/vectors/delete  with the ids + namespace.
  const url = `https://${host}/vectors/delete`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Api-Key": apiKey,
      "Content-Type": "application/json",
      "X-Pinecone-API-Version": "2024-07",
    },
    body: JSON.stringify({ ids, namespace: NAMESPACE }),
  });

  const text = await res.text();
  if (!res.ok) {
    console.error(`✗ HTTP ${res.status}: ${text}`);
    process.exit(1);
  }
  console.log(`✓ HTTP ${res.status}: ${text || "(empty body — Pinecone returns {} on success)"}`);
  console.log(`\nDone. Re-run a verification query or check the Pinecone console — the namespace should now contain only chunked records (ids like strategy-001-01).`);
}

main().catch((err) => {
  console.error("Purge failed:", err);
  process.exit(1);
});
