import OpenAI from "openai";
import { getPineconeIndex } from "../config/pinecone";
import { IContext } from "../models/Conversation";

const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIMENSION = 1536;

let openai: OpenAI | null = null;

const getOpenAI = (): OpenAI => {
  if (!openai) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("OPENAI_API_KEY is not set");
    openai = new OpenAI({ apiKey });
  }
  return openai;
};

/**
 * Generate embedding for a single text using OpenAI.
 */
export const embedText = async (text: string): Promise<number[]> => {
  const res = await getOpenAI().embeddings.create({
    model: EMBEDDING_MODEL,
    input: text.slice(0, 8191), // model limit
  });
  const vector = res.data[0]?.embedding;
  if (!vector || vector.length !== EMBEDDING_DIMENSION) {
    throw new Error("Invalid embedding response");
  }
  return vector;
};

/**
 * Build searchable text from conversation title and context (for indexing and querying).
 */
export const toSearchableText = (title: string, context: IContext): string => {
  const parts = [
    title,
    context.place,
    context.person,
    context.personRole,
    context.reason,
    context.goal,
    context.additionalInfo,
  ].filter(Boolean);
  return parts.join(" ");
};

/**
 * Check if Pinecone is configured (so callers can skip vector features when optional).
 */
export const isPineconeConfigured = (): boolean => {
  return Boolean(process.env.PINECONE_API_KEY);
};

/** Metadata stored with each vector (filterable in Pinecone). */
export interface ConversationVectorMetadata {
  userId: string;
  conversationId: string;
  title: string;
}

/**
 * Index a conversation in Pinecone for semantic search.
 * Uses namespace = userId so queries are per-user.
 */
export const indexConversation = async (
  userId: string,
  conversationId: string,
  title: string,
  context: IContext
): Promise<void> => {
  if (!isPineconeConfigured()) return;

  const text = toSearchableText(title, context);
  const vector = await embedText(text);
  const index = getPineconeIndex();
  const namespace = index.namespace(userId);

  await namespace.upsert({
    records: [
      {
        id: conversationId,
        values: vector,
        metadata: {
          userId,
          conversationId,
          title: title.slice(0, 1024), // Pinecone metadata limit
        },
      },
    ],
  });
};

/**
 * Find conversations similar to the given text, for a user.
 * Returns top K conversation IDs with scores.
 */
export const findSimilarConversations = async (
  userId: string,
  queryText: string,
  topK: number = 5
): Promise<{ conversationId: string; title?: string; score?: number }[]> => {
  if (!isPineconeConfigured()) {
    return [];
  }

  const vector = await embedText(queryText);
  const index = getPineconeIndex();
  const namespace = index.namespace(userId);

  const result = await namespace.query({
    vector,
    topK,
    includeMetadata: true,
  });

  return (result.matches || []).map((m) => ({
    conversationId: m.id!,
    title: (m.metadata?.title as string) ?? undefined,
    score: m.score ?? undefined,
  }));
};

/**
 * Remove a conversation from the vector index (e.g. when deleted).
 */
export const removeConversationFromIndex = async (
  userId: string,
  conversationId: string
): Promise<void> => {
  if (!isPineconeConfigured()) return;

  const index = getPineconeIndex();
  const namespace = index.namespace(userId);
  await namespace.deleteOne({ id: conversationId });
};
