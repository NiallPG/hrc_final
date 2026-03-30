/**
 * API Contract Tests — Conversation & Metrics endpoints
 *
 * Pre-conditions:
 *   - Backend running at http://localhost:4000 (with OpenAI configured for /start and /respond)
 *
 * Run: npm run test:contract
 */

const axios = require("axios");

const BASE = "http://localhost:4000/api";
const client = axios.create({ baseURL: BASE, timeout: 30000, validateStatus: () => true });

const uniqueEmail = () => `conv_contract_${Date.now()}@test.com`;

let token;
let userId;

beforeAll(async () => {
  const email = uniqueEmail();
  const res = await client.post("/auth/signup", { email, password: "pass1234", name: "Contract Conv User" });
  token = res.data.data.token;
  userId = res.data.data.user.id;
});

const authHeader = () => ({ Authorization: `Bearer ${token}` });

const convPayload = {
  title: "Contract Test Conversation",
  context: {
    place: "Office",
    person: "Manager",
    personRole: "Direct supervisor",
    reason: "Discuss performance",
    goal: "Agree on improvement plan",
  },
};

describe("POST /api/conversations — response shape", () => {
  it("returns { success: true, data: { _id, title, context, status, messages, userId } }", async () => {
    const res = await client.post("/conversations", convPayload, { headers: authHeader() });

    expect(res.status).toBe(201);
    expect(res.data.success).toBe(true);

    const { data } = res.data;
    expect(data).toHaveProperty("_id");
    expect(data).toHaveProperty("title", convPayload.title);
    expect(data).toHaveProperty("context");
    expect(data).toHaveProperty("status", "draft");
    expect(Array.isArray(data.messages)).toBe(true);
    expect(data).toHaveProperty("userId");
  });
});

describe("GET /api/conversations — response shape", () => {
  it("returns { success: true, count: number, data: array }", async () => {
    await client.post("/conversations", convPayload, { headers: authHeader() });

    const res = await client.get("/conversations", { headers: authHeader() });

    expect(res.status).toBe(200);
    expect(res.data.success).toBe(true);
    expect(typeof res.data.count).toBe("number");
    expect(Array.isArray(res.data.data)).toBe(true);
  });
});

describe("POST /api/conversations/:id/start — suggestions shape", () => {
  it("each suggestion has text, archetype, description", async () => {
    const createRes = await client.post("/conversations", convPayload, { headers: authHeader() });
    const id = createRes.data.data._id;

    const res = await client.post(`/conversations/${id}/start`, {}, { headers: authHeader() });

    if (res.status === 503) {
      console.warn("OpenAI quota exceeded — skipping suggestion shape test");
      return;
    }

    expect(res.status).toBe(200);
    expect(res.data.success).toBe(true);
    expect(Array.isArray(res.data.data.suggestions)).toBe(true);

    if (res.data.data.suggestions.length > 0) {
      const suggestion = res.data.data.suggestions[0];
      expect(suggestion).toHaveProperty("text");
      expect(suggestion).toHaveProperty("archetype");
      expect(suggestion).toHaveProperty("description");
      expect(typeof suggestion.text).toBe("string");
    }
  });
});

describe("POST /api/conversations/:id/respond — response shape", () => {
  it("returns otherPersonResponse (string) and nextSuggestions (array)", async () => {
    const createRes = await client.post("/conversations", convPayload, { headers: authHeader() });
    const id = createRes.data.data._id;

    await client.post(`/conversations/${id}/start`, {}, { headers: authHeader() });

    const res = await client.post(
      `/conversations/${id}/respond`,
      { message: "I appreciate the feedback and want to work on this", isCustomMessage: false },
      { headers: authHeader() }
    );

    if (res.status === 503) {
      console.warn("OpenAI quota exceeded — skipping respond shape test");
      return;
    }

    expect(res.status).toBe(200);
    expect(res.data.success).toBe(true);
    expect(typeof res.data.data.otherPersonResponse).toBe("string");
    expect(Array.isArray(res.data.data.nextSuggestions)).toBe(true);
    expect(res.data.data).toHaveProperty("conversation");
  });
});

describe("GET /api/metrics/overview — response shape", () => {
  it("returns required metric fields", async () => {
    const res = await client.get("/metrics/overview", { headers: authHeader() });

    expect(res.status).toBe(200);
    expect(res.data.success).toBe(true);

    const { data } = res.data;
    expect(data).toHaveProperty("totalConversations");
    expect(data).toHaveProperty("completedConversations");
    expect(data).toHaveProperty("completionRate");
    expect(data).toHaveProperty("avgRating");
    expect(typeof data.totalConversations).toBe("number");
    expect(typeof data.completionRate).toBe("number");
  });
});

describe("GET /api/metrics/activity?period=weekly&range=4 — response shape", () => {
  it("returns activity array of length 4", async () => {
    const res = await client.get("/metrics/activity?period=weekly&range=4", { headers: authHeader() });

    expect(res.status).toBe(200);
    expect(res.data.success).toBe(true);
    expect(Array.isArray(res.data.data.activity)).toBe(true);
    expect(res.data.data.activity).toHaveLength(4);

    const entry = res.data.data.activity[0];
    expect(entry).toHaveProperty("label");
    expect(entry).toHaveProperty("count");
  });
});
