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

/** Namespace for LMS communication strategy documents (shared across users). */
const LMS_NAMESPACE = "lms-content";

/**
 * Final cap on strategy chunks injected into the coaching prompt, after
 * deduping by parent framework. Bigger than 1 so the LLM sees range
 * (e.g. SBI + De-escalation + Opening Script) rather than one framework only.
 */
const RAG_STRATEGY_K = 3;

/**
 * Pre-dedup over-fetch from the lms-content namespace. The namespace stores
 * many sub-chunks per source framework (BATNA-01, BATNA-02, …); without
 * over-fetch + dedup we'd often return three sibling chunks of the same
 * framework and crowd out other relevant strategies. Raise if the corpus
 * grows enough that 10 candidates is no longer wide enough to surface
 * 3 distinct frameworks.
 */
const RAG_STRATEGY_OVERFETCH = 10;

/** Top-K past conversations to fetch from the user's per-user namespace. */
const RAG_USER_TOP_K = 3;

export interface CoachingStrategy {
  title: string;
  category?: string;
  content: string;
  score: number;
}

export interface CoachingPastConversation {
  title?: string;
  conversationId: string;
  score: number;
}

export interface CoachingContext {
  strategies: CoachingStrategy[];
  pastConversations: CoachingPastConversation[];
}

/**
 * Query both lms-content and user conversation namespaces in parallel,
 * returning relevant strategies and past conversations for AI coaching.
 * Returns empty context if Pinecone is not configured or queries fail.
 */
export const getCoachingContext = async (
  query: string,
  userId: string
): Promise<CoachingContext> => {
  if (!isPineconeConfigured()) {
    return { strategies: [], pastConversations: [] };
  }

  try {
    const vector = await embedText(query.slice(0, 8191));
    const index = getPineconeIndex();

    const [strategyResult, conversationResult] = await Promise.all([
      index.namespace(LMS_NAMESPACE).query({
        vector,
        topK: RAG_STRATEGY_OVERFETCH,
        includeMetadata: true,
      }),
      index.namespace(userId).query({
        vector,
        topK: RAG_USER_TOP_K,
        includeMetadata: true,
      }),
    ]);

    // Dedup strategy hits by parent framework so the LLM sees diverse
    // strategies instead of three sibling chunks of the same framework.
    // Pinecone returns matches sorted by score desc, so the first match
    // we see for any given parent is the highest-scoring one.
    const seenParents = new Set<string>();
    const strategies: CoachingStrategy[] = [];
    for (const m of strategyResult.matches || []) {
      if (m.score == null) continue;
      // parent_id is set on chunked records; for legacy whole-doc records
      // (no parent_id), fall back to the record id itself so each one is
      // treated as its own framework.
      const parentKey =
        (m.metadata?.parent_id as string | undefined) ?? m.id ?? "";
      if (seenParents.has(parentKey)) continue;
      seenParents.add(parentKey);
      strategies.push({
        title: (m.metadata?.title as string) ?? "Strategy",
        category: m.metadata?.category as string | undefined,
        content: (m.metadata?.content as string) ?? "",
        score: m.score,
      });
      if (strategies.length >= RAG_STRATEGY_K) break;
    }

    const pastConversations: CoachingPastConversation[] = (
      conversationResult.matches || []
    )
      .filter((m) => m.score != null)
      .map((m) => ({
        title: m.metadata?.title as string | undefined,
        conversationId: m.id ?? "",
        score: m.score!,
      }));

    return { strategies, pastConversations };
  } catch (err) {
    console.error("Pinecone RAG query error:", err);
    return { strategies: [], pastConversations: [] };
  }
};
