/**
 * API Contract Tests — Auth endpoints
 *
 * Pre-conditions:
 *   - Backend running at http://localhost:4000
 *
 * Run: npm run test:contract
 *
 * These tests verify that the backend's response shapes match
 * what the frontend's service layer expects.
 */

const axios = require("axios");

const BASE = "http://localhost:4000/api";
const client = axios.create({ baseURL: BASE, timeout: 10000, validateStatus: () => true });

const uniqueEmail = () => `contract_${Date.now()}@test.com`;

describe("POST /api/auth/signup — response shape", () => {
  it("returns { success: true, data: { user, token } }", async () => {
    const email = uniqueEmail();
    const res = await client.post("/auth/signup", { email, password: "pass1234", name: "Contract User" });

    expect(res.status).toBe(201);
    expect(res.data.success).toBe(true);
    expect(res.data.data).toHaveProperty("user");
    expect(res.data.data).toHaveProperty("token");
    expect(typeof res.data.data.token).toBe("string");
  });

  it("user object has id, email, name, profile, settings fields", async () => {
    const email = uniqueEmail();
    const res = await client.post("/auth/signup", { email, password: "pass1234", name: "Shape Test" });

    const { user } = res.data.data;
    expect(user).toHaveProperty("id");
    expect(user).toHaveProperty("email", email);
    expect(user).toHaveProperty("name");
    expect(user).toHaveProperty("profile");
    expect(user).toHaveProperty("settings");
    expect(user).not.toHaveProperty("password");
  });

  it("error responses have { success: false, message: string } shape", async () => {
    const res = await client.post("/auth/signup", { email: uniqueEmail() }); // missing password/name

    expect(res.status).toBe(400);
    expect(res.data.success).toBe(false);
    expect(typeof res.data.message).toBe("string");
  });

  it("duplicate email returns { success: false, message: string }", async () => {
    const email = uniqueEmail();
    await client.post("/auth/signup", { email, password: "pass1234", name: "First" });
    const res = await client.post("/auth/signup", { email, password: "pass1234", name: "Second" });

    expect(res.status).toBe(400);
    expect(res.data.success).toBe(false);
    expect(typeof res.data.message).toBe("string");
  });
});

describe("POST /api/auth/login — response shape", () => {
  let testEmail;
  const testPassword = "pass5678";

  beforeAll(async () => {
    testEmail = uniqueEmail();
    await client.post("/auth/signup", { email: testEmail, password: testPassword, name: "Login Shape" });
  });

  it("returns { success: true, message, data: { user, token } }", async () => {
    const res = await client.post("/auth/login", { email: testEmail, password: testPassword });

    expect(res.status).toBe(200);
    expect(res.data.success).toBe(true);
    expect(typeof res.data.message).toBe("string");
    expect(res.data.data).toHaveProperty("user");
    expect(res.data.data).toHaveProperty("token");
  });

  it("user object has id, email, name, profile, settings, onboardingComplete", async () => {
    const res = await client.post("/auth/login", { email: testEmail, password: testPassword });
    const { user } = res.data.data;

    expect(user).toHaveProperty("id");
    expect(user).toHaveProperty("email");
    expect(user).toHaveProperty("name");
    expect(user).toHaveProperty("profile");
    expect(user).toHaveProperty("settings");
    expect(user).toHaveProperty("onboardingComplete");
  });

  it("wrong password returns 401 with { success: false, message }", async () => {
    const res = await client.post("/auth/login", { email: testEmail, password: "wrongpass" });

    expect(res.status).toBe(401);
    expect(res.data.success).toBe(false);
    expect(typeof res.data.message).toBe("string");
  });
});

describe("GET /api/auth/me — response shape", () => {
  let token;

  beforeAll(async () => {
    const email = uniqueEmail();
    const res = await client.post("/auth/signup", { email, password: "pass1234", name: "Me Shape" });
    token = res.data.data.token;
  });

  it("returns { success: true, data: { user } } with all required fields", async () => {
    const res = await client.get("/auth/me", { headers: { Authorization: `Bearer ${token}` } });

    expect(res.status).toBe(200);
    expect(res.data.success).toBe(true);
    expect(res.data.data).toHaveProperty("user");

    const { user } = res.data.data;
    expect(user).toHaveProperty("id");
    expect(user).toHaveProperty("email");
    expect(user).toHaveProperty("name");
    expect(user).not.toHaveProperty("password");
  });

  it("without token returns 401 with { success: false }", async () => {
    const res = await client.get("/auth/me");

    expect(res.status).toBe(401);
    expect(res.data.success).toBe(false);
    expect(typeof res.data.message).toBe("string");
  });
});
