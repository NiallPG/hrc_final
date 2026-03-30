jest.mock("openai");
jest.mock("../../config/pinecone", () => ({
  getPineconeIndex: jest.fn(),
  getPineconeClient: jest.fn(),
  getPineconeIndexName: jest.fn().mockReturnValue("dialogix-test"),
}));

import {
  embedText,
  toSearchableText,
  isPineconeConfigured,
  indexConversation,
  findSimilarConversations,
  removeConversationFromIndex,
  getCoachingContext,
} from "../../services/vectorService";
import { getPineconeIndex } from "../../config/pinecone";
import OpenAI from "openai";
import { IContext } from "../../models/Conversation";

const mockInstance = new (OpenAI as any)({});
const mockEmbeddingsCreate = mockInstance.embeddings.create as jest.Mock;

const mockNamespace = {
  upsert: jest.fn().mockResolvedValue(undefined),
  query: jest.fn().mockResolvedValue({ matches: [] }),
  deleteOne: jest.fn().mockResolvedValue(undefined),
};

const mockIndex = {
  namespace: jest.fn().mockReturnValue(mockNamespace),
};

const context: IContext = {
  place: "Office",
  person: "Sarah",
  personRole: "Manager",
  reason: "Discuss workload",
  goal: "Get priorities aligned",
  additionalInfo: "She is busy",
};

beforeEach(() => {
  jest.clearAllMocks();
  mockEmbeddingsCreate.mockResolvedValue({
    data: [{ embedding: new Array(1536).fill(0.1) }],
  });
  (getPineconeIndex as jest.Mock).mockReturnValue(mockIndex);
  mockIndex.namespace.mockReturnValue(mockNamespace);
  mockNamespace.upsert.mockResolvedValue(undefined);
  mockNamespace.query.mockResolvedValue({ matches: [] });
  mockNamespace.deleteOne.mockResolvedValue(undefined);
});

describe("toSearchableText", () => {
  it("joins all defined fields", () => {
    const result = toSearchableText("My title", context);
    expect(result).toContain("My title");
    expect(result).toContain("Office");
    expect(result).toContain("Sarah");
    expect(result).toContain("Manager");
  });

  it("filters out undefined fields", () => {
    const partial: IContext = { place: "Zoom" };
    const result = toSearchableText("Title", partial);
    expect(result).toBe("Title Zoom");
  });

  it("returns just the title when context is empty", () => {
    expect(toSearchableText("My title", {})).toBe("My title");
  });
});

describe("isPineconeConfigured", () => {
  it("returns false when PINECONE_API_KEY is not set", () => {
    const original = process.env.PINECONE_API_KEY;
    delete process.env.PINECONE_API_KEY;
    expect(isPineconeConfigured()).toBe(false);
    process.env.PINECONE_API_KEY = original ?? "";
  });

  it("returns true when PINECONE_API_KEY is set", () => {
    const original = process.env.PINECONE_API_KEY;
    process.env.PINECONE_API_KEY = "test-key";
    expect(isPineconeConfigured()).toBe(true);
    if (original !== undefined) process.env.PINECONE_API_KEY = original;
    else delete process.env.PINECONE_API_KEY;
  });
});

describe("embedText", () => {
  it("calls embeddings.create with text-embedding-3-small", async () => {
    await embedText("hello world");
    expect(mockEmbeddingsCreate).toHaveBeenCalledWith(
      expect.objectContaining({ model: "text-embedding-3-small" })
    );
  });

  it("returns the embedding array", async () => {
    const result = await embedText("hello");
    expect(result).toHaveLength(1536);
  });

  it("truncates input to 8191 characters", async () => {
    const longText = "a".repeat(10000);
    await embedText(longText);
    const call = mockEmbeddingsCreate.mock.calls[0][0];
    expect(call.input.length).toBeLessThanOrEqual(8191);
  });

  it("throws when embedding has wrong dimension", async () => {
    mockEmbeddingsCreate.mockResolvedValueOnce({
      data: [{ embedding: new Array(10).fill(0.1) }],
    });
    await expect(embedText("test")).rejects.toThrow("Invalid embedding response");
  });
});

describe("indexConversation", () => {
  it("calls namespace.upsert with correct id and metadata when Pinecone configured", async () => {
    process.env.PINECONE_API_KEY = "test-key";
    await indexConversation("user1", "conv1", "My Conversation", context);
    expect(mockNamespace.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        records: expect.arrayContaining([
          expect.objectContaining({
            id: "conv1",
            metadata: expect.objectContaining({ userId: "user1", conversationId: "conv1" }),
          }),
        ]),
      })
    );
    delete process.env.PINECONE_API_KEY;
  });

  it("no-ops when Pinecone is not configured", async () => {
    delete process.env.PINECONE_API_KEY;
    await indexConversation("user1", "conv1", "Title", context);
    expect(mockNamespace.upsert).not.toHaveBeenCalled();
    expect(mockEmbeddingsCreate).not.toHaveBeenCalled();
  });
});

describe("findSimilarConversations", () => {
  it("returns empty array when Pinecone not configured", async () => {
    delete process.env.PINECONE_API_KEY;
    const result = await findSimilarConversations("user1", "query", 5);
    expect(result).toEqual([]);
    expect(mockEmbeddingsCreate).not.toHaveBeenCalled();
  });

  it("maps matches to { conversationId, title, score } shape", async () => {
    process.env.PINECONE_API_KEY = "test-key";
    mockNamespace.query.mockResolvedValueOnce({
      matches: [
        { id: "conv-abc", metadata: { title: "My Convo" }, score: 0.9 },
        { id: "conv-xyz", metadata: { title: "Another" }, score: 0.7 },
      ],
    });
    const result = await findSimilarConversations("user1", "test query", 5);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ conversationId: "conv-abc", title: "My Convo", score: 0.9 });
    delete process.env.PINECONE_API_KEY;
  });

  it("respects topK argument in the query call", async () => {
    process.env.PINECONE_API_KEY = "test-key";
    await findSimilarConversations("user1", "query", 3);
    expect(mockNamespace.query).toHaveBeenCalledWith(
      expect.objectContaining({ topK: 3 })
    );
    delete process.env.PINECONE_API_KEY;
  });
});

describe("removeConversationFromIndex", () => {
  it("calls namespace.deleteOne with correct id", async () => {
    process.env.PINECONE_API_KEY = "test-key";
    await removeConversationFromIndex("user1", "conv-abc");
    expect(mockNamespace.deleteOne).toHaveBeenCalledWith({ id: "conv-abc" });
    delete process.env.PINECONE_API_KEY;
  });

  it("no-ops when Pinecone not configured", async () => {
    delete process.env.PINECONE_API_KEY;
    await removeConversationFromIndex("user1", "conv-abc");
    expect(mockNamespace.deleteOne).not.toHaveBeenCalled();
  });
});

describe("getCoachingContext", () => {
  it("returns empty context when Pinecone not configured", async () => {
    delete process.env.PINECONE_API_KEY;
    const result = await getCoachingContext("query", "user1");
    expect(result).toEqual({ strategies: [], pastConversations: [] });
  });

  it("returns empty context on error (swallows error)", async () => {
    process.env.PINECONE_API_KEY = "test-key";
    mockEmbeddingsCreate.mockRejectedValueOnce(new Error("Network error"));
    const result = await getCoachingContext("query", "user1");
    expect(result).toEqual({ strategies: [], pastConversations: [] });
    delete process.env.PINECONE_API_KEY;
  });

  it("maps strategy matches with title, content, category, score", async () => {
    process.env.PINECONE_API_KEY = "test-key";
    mockNamespace.query
      .mockResolvedValueOnce({
        matches: [
          { id: "s1", metadata: { title: "SBI Model", category: "feedback", content: "SBI technique" }, score: 0.95 },
        ],
      })
      .mockResolvedValueOnce({ matches: [] });
    const result = await getCoachingContext("feedback query", "user1");
    expect(result.strategies).toHaveLength(1);
    expect(result.strategies[0].title).toBe("SBI Model");
    expect(result.strategies[0].content).toBe("SBI technique");
    expect(result.strategies[0].score).toBe(0.95);
    delete process.env.PINECONE_API_KEY;
  });

  it("maps past conversation matches with conversationId, title, score", async () => {
    process.env.PINECONE_API_KEY = "test-key";
    mockNamespace.query
      .mockResolvedValueOnce({ matches: [] })
      .mockResolvedValueOnce({
        matches: [
          { id: "conv-abc", metadata: { title: "Past Meeting" }, score: 0.8 },
        ],
      });
    const result = await getCoachingContext("meeting query", "user1");
    expect(result.pastConversations).toHaveLength(1);
    expect(result.pastConversations[0].conversationId).toBe("conv-abc");
    expect(result.pastConversations[0].title).toBe("Past Meeting");
    delete process.env.PINECONE_API_KEY;
  });
});
