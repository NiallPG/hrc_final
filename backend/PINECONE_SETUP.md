# Pinecone integration

This is auto generated (Niall)

The backend can use **Pinecone** as a vector database for **semantic search over conversations**. If Pinecone is not configured, the app runs normally; vector features are skipped.

## What it does

- **Index**: When a conversation is created, its title and context (place, person, goal, etc.) are embedded with OpenAI and stored in Pinecone (per-user namespace).
- **Search**: `GET /api/conversations/similar?q=...` returns conversations similar to the query text.
- **Delete**: When a conversation is deleted, its vector is removed from Pinecone.

## Setup

### 1. Environment variables

Add to your `.env`:

```env
# Optional: omit to disable vector search
PINECONE_API_KEY=your-pinecone-api-key
PINECONE_INDEX_NAME=dialogix-conversations
```

Get an API key at [Pinecone Console](https://app.pinecone.io/).

### 2. Create the index in Pinecone

Create an index with:

- **Dimension**: `1536` (OpenAI `text-embedding-3-small`)
- **Metric**: `cosine` (default)
- **Name**: same as `PINECONE_INDEX_NAME` (e.g. `dialogix-conversations`)

You can create it in the Pinecone console or via their API/CLI.

### 3. OpenAI

Embeddings use the same `OPENAI_API_KEY` you already use for chat. No extra config.

## API

- **Similar conversations** (requires auth):  
  `GET /api/conversations/similar?q=negotiate%20with%20manager&topK=5`  
  Returns `{ success, data: [ { conversationId, title?, score? }, ... ] }`.

## Optional: init on startup

Pinecone is lazy-initialized on first use. To validate the connection at startup, you can call `getPineconeIndex()` after `connectDB()` in `src/index.ts` when `PINECONE_API_KEY` is set (and catch errors there).
