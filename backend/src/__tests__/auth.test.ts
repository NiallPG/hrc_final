import request from "supertest";
import express from "express";
import mongoose from "mongoose";
import { connectDB } from "../config/database";
import authRoutes from "../routes/authRoutes";

// Create a test app
const app = express();
app.use(express.json());
app.use("/api/auth", authRoutes);

// Test data
const testUser = {
  email: "test@example.com",
  password: "password123",
  name: "Test User",
};

let authToken: string;

// Connect to test database before running tests
beforeAll(async () => {
  // Use a test database
  process.env.MONGODB_URI = "mongodb://localhost:27017/dialogix_test";
  await connectDB();
}, 30000);

// Clean up after tests
afterAll(async () => {
  // Clean up test user
  const User = mongoose.model("User");
  await User.deleteMany({ email: testUser.email });

  // Close database connection
  await mongoose.connection.close();
}, 30000);

describe("Auth Endpoints", () => {
  describe("POST /api/auth/signup", () => {
    it("should create a new user and return a token", async () => {
      const response = await request(app)
        .post("/api/auth/signup")
        .send(testUser)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe("User created successfully");
      expect(response.body.data).toHaveProperty("user");
      expect(response.body.data).toHaveProperty("token");
      expect(response.body.data.user.email).toBe(testUser.email);
      expect(response.body.data.user.name).toBe(testUser.name);
      expect(response.body.data.user).not.toHaveProperty("password");

      // Save token for later tests
      authToken = response.body.data.token;
    });

    it("should not allow duplicate email", async () => {
      const response = await request(app)
        .post("/api/auth/signup")
        .send(testUser)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe("User already exists with this email");
    });

    it("should require all fields", async () => {
      const response = await request(app)
        .post("/api/auth/signup")
        .send({ email: "test2@example.com" })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe(
        "Please provide email, password, and name"
      );
    });
  });

  describe("POST /api/auth/login", () => {
    it("should login with correct credentials", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: testUser.email,
          password: testUser.password,
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe("Login successful");
      expect(response.body.data).toHaveProperty("user");
      expect(response.body.data).toHaveProperty("token");
      expect(response.body.data.user.email).toBe(testUser.email);
    });

    it("should not login with incorrect password", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: testUser.email,
          password: "wrongpassword",
        })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe("Invalid credentials");
    });

    it("should not login with non-existent email", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          email: "nonexistent@example.com",
          password: "password123",
        })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe("Invalid credentials");
    });

    it("should require all fields", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({ email: testUser.email })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe("Please provide email and password");
    });
  });

  describe("GET /api/auth/me", () => {
    it("should get current user with valid token", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty("user");
      expect(response.body.data.user.email).toBe(testUser.email);
      expect(response.body.data.user.name).toBe(testUser.name);
    });

    it("should not allow access without token", async () => {
      const response = await request(app).get("/api/auth/me").expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("Not authorized");
    });

    it("should not allow access with invalid token", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", "Bearer invalid_token")
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain("Invalid token");
    });
  });
});
