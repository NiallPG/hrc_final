import request from "supertest";
import { Express } from "express";

let userCounter = 0;

export const makeUserPayload = (overrides: Partial<{ email: string; password: string; name: string }> = {}) => ({
  email: `user_${Date.now()}_${++userCounter}@test.com`,
  password: "password123",
  name: "Test User",
  ...overrides,
});

export const makeConversationPayload = (overrides: Record<string, any> = {}) => ({
  title: "Test Conversation",
  context: {
    place: "Office",
    person: "Manager",
    personRole: "Direct supervisor",
    reason: "Performance review",
    goal: "Discuss promotion",
  },
  ...overrides,
});

export const makeOnboardingPayload = (overrides: Record<string, any> = {}) => ({
  profession: "Software Engineer",
  role: "Senior Developer",
  industry: "Technology",
  primaryGoal: "Improve assertiveness",
  comfortLevel: 3,
  ...overrides,
});

/**
 * Creates a user via signup and returns { token, userId, email }.
 */
export const seedUser = async (app: Express) => {
  const payload = makeUserPayload();
  const res = await request(app).post("/api/auth/signup").send(payload).expect(201);
  return {
    token: res.body.data.token as string,
    userId: res.body.data.user.id as string,
    email: payload.email,
  };
};

/**
 * Creates a conversation for the given user token.
 */
export const seedConversation = async (
  app: Express,
  token: string,
  overrides: Record<string, any> = {}
) => {
  const res = await request(app)
    .post("/api/conversations")
    .set("Authorization", `Bearer ${token}`)
    .send(makeConversationPayload(overrides))
    .expect(201);
  return res.body.data;
};

/**
 * Creates a conversation, starts it, responds once, then ends it.
 * Returns the inactive conversation document.
 */
export const seedInactiveConversation = async (app: Express, token: string) => {
  const conv = await seedConversation(app, token);
  const id = conv._id;

  await request(app)
    .post(`/api/conversations/${id}/start`)
    .set("Authorization", `Bearer ${token}`);

  await request(app)
    .post(`/api/conversations/${id}/respond`)
    .set("Authorization", `Bearer ${token}`)
    .send({ message: "Hello there", isCustomMessage: false });

  const endRes = await request(app)
    .patch(`/api/conversations/${id}/end`)
    .set("Authorization", `Bearer ${token}`);

  return endRes.body.data;
};
