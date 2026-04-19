import request from "supertest";
import mongoose from "mongoose";
import { createTestApp } from "../helpers/createTestApp";
import { connectTestDB, closeTestDB, cleanupUsers, cleanupPasswordResetTokens } from "../helpers/db";
import { seedUser } from "../helpers/factories";
import { PasswordResetToken } from "../../models/PasswordResetToken";

const app = createTestApp();
const emails: string[] = [];

beforeAll(async () => {
  await connectTestDB();
});

afterAll(async () => {
  await cleanupUsers(emails);
  await closeTestDB();
});

describe("POST /api/auth/forgot-password", () => {
  it("returns generic success for non-existent email (no user enumeration)", async () => {
    const res = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "doesnotexist@nowhere.com" })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toContain("If an account with that email exists");
  });

  it("returns 400 when email is missing", async () => {
    const res = await request(app)
      .post("/api/auth/forgot-password")
      .send({})
      .expect(400);

    expect(res.body.success).toBe(false);
  });

  it("never returns resetToken in response body (even for existing user)", async () => {
    const { email } = await seedUser(app);
    emails.push(email);

    await cleanupPasswordResetTokens(email);

    const res = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.resetToken).toBeUndefined();

    await cleanupPasswordResetTokens(email);
  });

  it("creates a PasswordResetToken document in DB", async () => {
    const { email } = await seedUser(app);
    emails.push(email);

    await cleanupPasswordResetTokens(email);
    await request(app).post("/api/auth/forgot-password").send({ email });

    const token = await PasswordResetToken.findOne({ email });
    expect(token).not.toBeNull();
    expect(token!.used).toBe(false);

    await cleanupPasswordResetTokens(email);
  });
});

describe("POST /api/auth/reset-password", () => {
  it("returns 400 when token or newPassword is missing", async () => {
    const res = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: "abc" })
      .expect(400);
    expect(res.body.success).toBe(false);
  });

  it("returns 400 for non-existent / invalid token", async () => {
    const res = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: "totallyinvalidtoken", newPassword: "newpass123" })
      .expect(400);
    expect(res.body.success).toBe(false);
  });

  it("resets password with valid token and marks token as used", async () => {
    const { email } = await seedUser(app);
    emails.push(email);

    await request(app).post("/api/auth/forgot-password").send({ email });
    const tokenDoc = await PasswordResetToken.findOne({ email, used: false });
    expect(tokenDoc).not.toBeNull();

    const res = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: tokenDoc!.token, newPassword: "brandnewpassword99" })
      .expect(200);

    expect(res.body.success).toBe(true);

    const updatedToken = await PasswordResetToken.findById(tokenDoc!._id);
    expect(updatedToken!.used).toBe(true);

    await cleanupPasswordResetTokens(email);
  });

  it("allows login with new password after reset", async () => {
    const { email } = await seedUser(app);
    emails.push(email);

    await request(app).post("/api/auth/forgot-password").send({ email });
    const tokenDoc = await PasswordResetToken.findOne({ email, used: false });

    await request(app)
      .post("/api/auth/reset-password")
      .send({ token: tokenDoc!.token, newPassword: "mynewpassword123" });

    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email, password: "mynewpassword123" })
      .expect(200);

    expect(loginRes.body.success).toBe(true);
    await cleanupPasswordResetTokens(email);
  });

  it("returns 400 when using an already-used token", async () => {
    const { email } = await seedUser(app);
    emails.push(email);

    await request(app).post("/api/auth/forgot-password").send({ email });
    const tokenDoc = await PasswordResetToken.findOne({ email, used: false });

    await request(app)
      .post("/api/auth/reset-password")
      .send({ token: tokenDoc!.token, newPassword: "pass1111" });

    const res = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: tokenDoc!.token, newPassword: "pass2222" })
      .expect(400);

    expect(res.body.success).toBe(false);
    await cleanupPasswordResetTokens(email);
  });
});

describe("POST /api/auth/change-password", () => {
  it("requires auth token", async () => {
    await request(app)
      .post("/api/auth/change-password")
      .send({ currentPassword: "password123", newPassword: "newpass123" })
      .expect(401);
  });

  it("changes password with correct currentPassword", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "password123", newPassword: "newpassword456" })
      .expect(200);

    expect(res.body.success).toBe(true);
  });

  it("returns 400 for wrong currentPassword", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "wrongpassword", newPassword: "newpassword456" })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain("incorrect");
  });

  it("returns 400 when currentPassword or newPassword is missing", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const res = await request(app)
      .post("/api/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "password123" })
      .expect(400);

    expect(res.body.success).toBe(false);
  });
});
