import request from "supertest";
import mongoose from "mongoose";
import { createTestApp } from "../helpers/createTestApp";
import { connectTestDB, closeTestDB, cleanupUsers, cleanupNotifications } from "../helpers/db";
import { seedUser } from "../helpers/factories";
import Notification from "../../models/Notification";

const app = createTestApp();
const emails: string[] = [];
const userIds: string[] = [];

beforeAll(async () => {
  await connectTestDB();
});

afterAll(async () => {
  for (const uid of userIds) await cleanupNotifications(uid);
  await cleanupUsers(emails);
  await closeTestDB();
});

const seedNotifications = async (userId: string) => {
  await Notification.create([
    { userId, type: "system", title: "Welcome", message: "Welcome to Dialogix", read: false },
    { userId, type: "practice_reminder", title: "Time to practice", message: "Practice today", read: false },
    { userId, type: "weekly_digest", title: "Weekly summary", message: "Here's your week", read: true },
  ]);
};

describe("GET /api/notifications", () => {
  it("returns paginated notifications for the authenticated user", async () => {
    const { token, userId, email } = await seedUser(app);
    emails.push(email);
    userIds.push(userId);

    await seedNotifications(userId);

    const res = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.notifications).toHaveLength(3);
    expect(res.body.data.pagination.page).toBe(1);
    expect(res.body.data.pagination.limit).toBe(20);
    expect(res.body.data.pagination.total).toBe(3);
  });

  it("returns only this user's notifications (not others)", async () => {
    const { token: tokenA, userId: userIdA, email: emailA } = await seedUser(app);
    const { token: tokenB, userId: userIdB, email: emailB } = await seedUser(app);
    emails.push(emailA, emailB);
    userIds.push(userIdA, userIdB);

    await seedNotifications(userIdA);

    const res = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${tokenB}`)
      .expect(200);

    expect(res.body.data.notifications).toHaveLength(0);
  });

  it("returns 401 without token", async () => {
    await request(app).get("/api/notifications").expect(401);
  });
});

describe("GET /api/notifications/unread-count", () => {
  it("returns count matching seeded unread notifications", async () => {
    const { token, userId, email } = await seedUser(app);
    emails.push(email);
    userIds.push(userId);

    await seedNotifications(userId); // 2 unread, 1 read

    const res = await request(app)
      .get("/api/notifications/unread-count")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.count).toBe(2);
  });
});

describe("PATCH /api/notifications/read-all", () => {
  it("marks all notifications as read and returns 200", async () => {
    const { token, userId, email } = await seedUser(app);
    emails.push(email);
    userIds.push(userId);

    await seedNotifications(userId);

    const res = await request(app)
      .patch("/api/notifications/read-all")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);

    const unreadCount = await Notification.countDocuments({ userId, read: false });
    expect(unreadCount).toBe(0);
  });

  it("unread-count returns 0 after read-all", async () => {
    const { token, userId, email } = await seedUser(app);
    emails.push(email);
    userIds.push(userId);

    await seedNotifications(userId);
    await request(app)
      .patch("/api/notifications/read-all")
      .set("Authorization", `Bearer ${token}`);

    const res = await request(app)
      .get("/api/notifications/unread-count")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.data.count).toBe(0);
  });
});

describe("PATCH /api/notifications/:id/read", () => {
  it("marks a single notification as read", async () => {
    const { token, userId, email } = await seedUser(app);
    emails.push(email);
    userIds.push(userId);

    const notif = await Notification.create({
      userId,
      type: "system",
      title: "Test",
      message: "Test message",
      read: false,
    });

    const res = await request(app)
      .patch(`/api/notifications/${notif._id}/read`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.read).toBe(true);
  });

  it("returns 404 for another user's notification", async () => {
    const { token: tokenA, userId: userIdA, email: emailA } = await seedUser(app);
    const { token: tokenB, email: emailB } = await seedUser(app);
    emails.push(emailA, emailB);
    userIds.push(userIdA);

    const notif = await Notification.create({
      userId: userIdA,
      type: "system",
      title: "Test",
      message: "Only for user A",
      read: false,
    });

    await request(app)
      .patch(`/api/notifications/${notif._id}/read`)
      .set("Authorization", `Bearer ${tokenB}`)
      .expect(404);
  });

  it("returns 404 for non-existent notification ID", async () => {
    const { token, email } = await seedUser(app);
    emails.push(email);

    const fakeId = new mongoose.Types.ObjectId().toString();
    await request(app)
      .patch(`/api/notifications/${fakeId}/read`)
      .set("Authorization", `Bearer ${token}`)
      .expect(404);
  });
});
