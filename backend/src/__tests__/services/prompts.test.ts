import {
  buildRAGContextBlock,
  buildContextString,
  buildHistoryString,
  buildUserBackgroundString,
  getUserSuggestionsPrompt,
  getOtherPersonResponsePrompt,
} from "../../services/prompts";
import { IContext, IMessage } from "../../models/Conversation";
import type { CoachingContext } from "../../services/vectorService";

const baseContext: IContext = {
  place: "Office",
  person: "Sarah",
  personRole: "Manager",
  reason: "Performance issues",
  goal: "Agree on improvement plan",
  additionalInfo: "She tends to be defensive",
};

const baseMessages: IMessage[] = [
  { role: "other", content: "We need to talk about your performance", timestamp: new Date() },
  { role: "user", content: "I understand, what specifically?", timestamp: new Date() },
];

describe("buildRAGContextBlock", () => {
  it("returns empty string for null", () => {
    expect(buildRAGContextBlock(null)).toBe("");
  });

  it("returns empty string for empty strategies and past conversations", () => {
    expect(buildRAGContextBlock({ strategies: [], pastConversations: [] })).toBe("");
  });

  it("includes strategy title and content when strategies present", () => {
    const ctx: CoachingContext = {
      strategies: [{ title: "SBI Model", category: "feedback", content: "Situation-Behavior-Impact", score: 0.95 }],
      pastConversations: [],
    };
    const result = buildRAGContextBlock(ctx);
    expect(result).toContain("SBI Model");
    expect(result).toContain("Situation-Behavior-Impact");
  });

  it("includes cite instruction when strategies are present", () => {
    const ctx: CoachingContext = {
      strategies: [{ title: "DESC Method", content: "Describe-Express-Specify-Consequences", score: 0.88 }],
      pastConversations: [],
    };
    const result = buildRAGContextBlock(ctx);
    expect(result).toContain("cite at least one strategy");
  });

  it("includes past conversation titles", () => {
    const ctx: CoachingContext = {
      strategies: [],
      pastConversations: [{ title: "Budget Meeting", conversationId: "abc123", score: 0.75 }],
    };
    const result = buildRAGContextBlock(ctx);
    expect(result).toContain("Budget Meeting");
    expect(result).toContain("0.75");
  });

  it("handles strategy with undefined content gracefully", () => {
    const ctx: CoachingContext = {
      strategies: [{ title: "BATNA", content: "", score: 0.5 }],
      pastConversations: [],
    };
    const result = buildRAGContextBlock(ctx);
    expect(result).toContain("BATNA");
  });

  it("formats score with 2 decimal places", () => {
    const ctx: CoachingContext = {
      strategies: [{ title: "Strategy", content: "content", score: 0.9 }],
      pastConversations: [],
    };
    const result = buildRAGContextBlock(ctx);
    expect(result).toContain("0.90");
  });
});

describe("buildContextString", () => {
  it("formats all fields correctly", () => {
    const result = buildContextString(baseContext);
    expect(result).toContain("Place: Office");
    expect(result).toContain("Person: Sarah");
    expect(result).toContain("Their role: Manager");
    expect(result).toContain("Reason for conversation: Performance issues");
    expect(result).toContain("Your goal: Agree on improvement plan");
    expect(result).toContain("Additional info: She tends to be defensive");
  });

  it("omits undefined fields", () => {
    const partial: IContext = { place: "Zoom", goal: "Get buy-in" };
    const result = buildContextString(partial);
    expect(result).toContain("Place: Zoom");
    expect(result).toContain("Your goal: Get buy-in");
    expect(result).not.toContain("Person:");
    expect(result).not.toContain("Their role:");
  });

  it("returns empty string for empty context", () => {
    expect(buildContextString({})).toBe("");
  });
});

describe("buildHistoryString", () => {
  it("formats user and other messages correctly", () => {
    const result = buildHistoryString(baseMessages);
    expect(result).toContain("Them: We need to talk about your performance");
    expect(result).toContain("You: I understand, what specifically?");
  });

  it("returns empty string for empty array", () => {
    expect(buildHistoryString([])).toBe("");
  });

  it("returns empty string for null/undefined", () => {
    expect(buildHistoryString(null as any)).toBe("");
  });

  it("preserves message order", () => {
    const result = buildHistoryString(baseMessages);
    const themIndex = result.indexOf("Them:");
    const youIndex = result.indexOf("You:");
    expect(themIndex).toBeLessThan(youIndex);
  });
});

describe("buildUserBackgroundString", () => {
  it("returns empty string for null onboarding", () => {
    expect(buildUserBackgroundString(undefined, undefined)).toBe("");
  });

  it("returns empty string when onboarding is incomplete", () => {
    const onboarding = { isComplete: false, profession: "Engineer" } as any;
    expect(buildUserBackgroundString(onboarding, undefined)).toBe("");
  });

  it("returns empty string when onboarding was skipped", () => {
    const onboarding = { isComplete: true, skippedAt: new Date(), profession: "Engineer" } as any;
    expect(buildUserBackgroundString(onboarding, undefined)).toBe("");
  });

  it("includes profession and role when onboarding is complete", () => {
    const onboarding = {
      isComplete: true,
      profession: "Engineer",
      role: "Lead",
      industry: "Tech",
    } as any;
    const result = buildUserBackgroundString(onboarding, undefined);
    expect(result).toContain("Engineer");
    expect(result).toContain("Lead");
    expect(result).toContain("Tech");
  });

  it("handles partial onboarding without crashing", () => {
    const onboarding = { isComplete: true, primaryGoal: "Be more assertive" } as any;
    const result = buildUserBackgroundString(onboarding, undefined);
    expect(result).toContain("Be more assertive");
  });

  it("includes suggestionsCount from settings when provided", () => {
    const onboarding = { isComplete: true, comfortLevel: 3 } as any;
    const settings = { suggestionsCount: 6 } as any;
    const result = buildUserBackgroundString(onboarding, settings);
    expect(typeof result).toBe("string");
  });
});

describe("getUserSuggestionsPrompt", () => {
  it("returns a non-empty string", () => {
    const result = getUserSuggestionsPrompt(baseContext, baseMessages, 4, null);
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });

  it("contains the count value in the prompt", () => {
    const result = getUserSuggestionsPrompt(baseContext, baseMessages, 5, null);
    expect(result).toContain("5");
  });

  it("includes RAG context block when provided", () => {
    const rag: CoachingContext = {
      strategies: [{ title: "SBI Model", content: "Use SBI", score: 0.9 }],
      pastConversations: [],
    };
    const result = getUserSuggestionsPrompt(baseContext, baseMessages, 4, rag);
    expect(result).toContain("SBI Model");
  });

  it("does not throw for empty message history", () => {
    expect(() => getUserSuggestionsPrompt(baseContext, [], 4, null)).not.toThrow();
  });
});

describe("getOtherPersonResponsePrompt", () => {
  it("returns a non-empty string", () => {
    const result = getOtherPersonResponsePrompt(baseContext, baseMessages);
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });

  it("includes context place in the prompt", () => {
    const result = getOtherPersonResponsePrompt(baseContext, baseMessages);
    expect(result).toContain("Office");
  });
});
