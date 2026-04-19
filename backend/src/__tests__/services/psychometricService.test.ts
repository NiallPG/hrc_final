jest.mock("openai");

import OpenAI from "openai";
import { computePersonalityProfile } from "../../services/psychometricService";
import { connectTestDB, closeTestDB, cleanupUsers } from "../helpers/db";
import { createTestApp } from "../helpers/createTestApp";
import { seedUser } from "../helpers/factories";
import User from "../../models/User";

const app = createTestApp();
const emails: string[] = [];

const mockInstance = new (OpenAI as any)({});
const mockCreate = mockInstance.chat.completions.create as jest.Mock;

const validProfileJson = {
  dimensions: {
    assertiveness: {
      score: 6,
      label: "moderate",
      description: "You push back when it matters but sometimes hesitate.",
    },
    empathy: {
      score: 8,
      label: "high",
      description: "You acknowledge others' feelings consistently.",
    },
    directness: {
      score: 5,
      label: "moderate",
      description: "You sometimes soften your message.",
    },
    conflictStyle: {
      value: "accommodating",
      description: "You lean toward yielding to keep the peace.",
    },
  },
  strengths: ["High empathy", "Good emotional awareness"],
  growthAreas: ["Directness when stakes are high", "Assertiveness in disagreement"],
  confidence: 0.62,
  summary: "You communicate warmly and listen well. Your directness is a growth area.",
};

beforeAll(async () => {
  await connectTestDB();
});

afterAll(async () => {
  await cleanupUsers(emails);
  await closeTestDB();
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe("computePersonalityProfile", () => {
  it("persists a valid profile returned by the AI", async () => {
    const { userId, email } = await seedUser(app);
    emails.push(email);

    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify(validProfileJson) } }],
    });

    const result = await computePersonalityProfile(userId);

    expect(result).not.toBeNull();
    expect(result!.dimensions.empathy.score).toBe(8);
    expect(result!.dimensions.conflictStyle.value).toBe("accommodating");
    expect(result!.strengths).toContain("High empathy");
    expect(result!.generatedAt).toBeInstanceOf(Date);

    const persisted = await User.findById(userId);
    expect(persisted?.personalityProfile?.dimensions.empathy.score).toBe(8);
    expect(persisted?.personalityProfileGeneratedAt).toBeInstanceOf(Date);
  });

  it("fails closed when AI returns invalid JSON (does not overwrite existing profile)", async () => {
    const { userId, email } = await seedUser(app);
    emails.push(email);

    // Seed an existing profile first
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: JSON.stringify(validProfileJson) } }],
    });
    await computePersonalityProfile(userId);

    // Now AI returns garbage
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: "not valid json at all" } }],
    });

    const result = await computePersonalityProfile(userId);
    expect(result).not.toBeNull();
    // The old profile is still there
    expect(result!.dimensions.empathy.score).toBe(8);

    const persisted = await User.findById(userId);
    expect(persisted?.personalityProfile?.dimensions.empathy.score).toBe(8);
  });

  it("fails closed when AI returns JSON that does not match the schema", async () => {
    const { userId, email } = await seedUser(app);
    emails.push(email);

    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              dimensions: { assertiveness: { score: 99 } },
              confidence: 2,
            }),
          },
        },
      ],
    });

    const result = await computePersonalityProfile(userId);
    // No prior profile, so result is null
    expect(result).toBeNull();

    const persisted = await User.findById(userId);
    expect(persisted?.personalityProfile).toBeFalsy();
  });
});
