import { Pinecone } from "@pinecone-database/pinecone";

let pinecone: Pinecone | null = null;

/**
 * Get or create the Pinecone client (lazy init).
 * Requires PINECONE_API_KEY in env.
 */
export const getPineconeClient = (): Pinecone => {
  if (!pinecone) {
    const apiKey = process.env.PINECONE_API_KEY;
    if (!apiKey) {
      throw new Error(
        "PINECONE_API_KEY is not set. Add it to .env to use vector search."
      );
    }
    pinecone = new Pinecone({ apiKey });
  }
  return pinecone;
};

/** Default index name; override with PINECONE_INDEX_NAME. Use dimension 1536 for OpenAI text-embedding-3-small. */
export const getPineconeIndexName = (): string =>
  process.env.PINECONE_INDEX_NAME || "dialogix-conversations";

/**
 * Get the Pinecone index for conversation vectors.
 * Index must exist in Pinecone with dimension 1536 (OpenAI text-embedding-3-small).
 * Reads PINECONE_INDEX_NAME at call time so .env is applied after dotenv loads.
 */
export const getPineconeIndex = () => {
  const pc = getPineconeClient();
  return pc.index(getPineconeIndexName());
};
