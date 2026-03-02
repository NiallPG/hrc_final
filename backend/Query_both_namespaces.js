/**
 * query-both-namespaces.js
 * 
 * Example: How to query BOTH the LMS content namespace and the user's
 * conversation namespace in a single search, then combine results
 * for the AI coaching prompt.
 * 
 * This is the key integration point — when a user starts a new
 * conversation or asks the AI coach a question, you search both:
 *   1. "lms-content" namespace → proprietary strategies
 *   2. user's namespace (their userId) → their past conversations
 * 
 * Then inject both into the GPT-4 prompt for contextual coaching.
 */

const { Pinecone } = require("@pinecone-database/pinecone");
const OpenAI = require("openai");
require("dotenv").config();

const LMS_NAMESPACE = "lms-content";
const EMBEDDING_MODEL = "text-embedding-3-small";

/**
 * Search both namespaces and return combined context for the AI coach.
 * 
 * @param {string} query - The user's message or conversation topic
 * @param {string} userId - The user's ID (their Pinecone namespace)
 * @returns {Object} - { strategies: [...], pastConversations: [...] }
 */
async function getCoachingContext(query, userId) {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
  const index = pinecone.index(process.env.PINECONE_INDEX_NAME);

  // Embed the query once — reuse for both searches
  const embeddingResponse = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: query,
  });
  const queryVector = embeddingResponse.data[0].embedding;

  // Search both namespaces in parallel
  const [strategyResults, conversationResults] = await Promise.all([
    // Search LMS strategies (shared across all users)
    index.namespace(LMS_NAMESPACE).query({
      vector: queryVector,
      topK: 3,
      includeMetadata: true,
    }),
    // Search user's past conversations (private to this user)
    index.namespace(userId).query({
      vector: queryVector,
      topK: 3,
      includeMetadata: true,
    }),
  ]);

  return {
    strategies: strategyResults.matches.map((m) => ({
      title: m.metadata.title,
      category: m.metadata.category,
      content: m.metadata.content,
      score: m.score,
    })),
    pastConversations: conversationResults.matches.map((m) => ({
      title: m.metadata.title,
      conversationId: m.metadata.conversationId,
      score: m.score,
    })),
  };
}

/**
 * Build the system prompt with retrieved context injected.
 */
function buildCoachingPrompt(context) {
  let systemPrompt = `You are Dialogix, an AI conversation coach. You help users practice and improve at difficult conversations.

You have access to two sources of context:

## Communication Strategies (from our expert library)
${context.strategies
  .map((s) => `### ${s.title} (relevance: ${s.score.toFixed(2)})\n${s.content}`)
  .join("\n\n")}

## User's Past Conversations
${
  context.pastConversations.length > 0
    ? context.pastConversations
        .map((c) => `- "${c.title}" (similarity: ${c.score.toFixed(2)})`)
        .join("\n")
    : "No relevant past conversations found."
}

Instructions:
- Reference specific strategies from the library when coaching the user.
- If the user has relevant past conversations, reference what they've practiced before.
- Be specific, actionable, and encouraging.
- Cite which strategy or framework you're drawing from.`;

  return systemPrompt;
}

// --- Demo ---
async function demo() {
  const query = "I need to ask my manager for a raise but I'm nervous";
  const userId = "68ebfef83ef8cf2f95c815ff"; // from your Pinecone screenshot

  console.log(`Query: "${query}"\n`);

  const context = await getCoachingContext(query, userId);

  console.log("Retrieved Strategies:");
  for (const s of context.strategies) {
    console.log(`  ${s.score.toFixed(4)} | ${s.title}`);
  }

  console.log("\nRetrieved Past Conversations:");
  for (const c of context.pastConversations) {
    console.log(`  ${c.score.toFixed(4)} | ${c.title}`);
  }

  console.log("\n--- Generated System Prompt (first 500 chars) ---");
  const prompt = buildCoachingPrompt(context);
  console.log(prompt.substring(0, 500) + "...");
}

demo().catch(console.error);