import {
  isValidObjectId,
  isValidContext,
  validateMessageInput,
  MAX_MESSAGE_LENGTH,
} from "../../controllers/conversationController";
import mongoose from "mongoose";

describe("isValidObjectId", () => {
  it("returns true for a valid ObjectId string", () => {
    expect(isValidObjectId(new mongoose.Types.ObjectId().toString())).toBe(true);
  });

  it("returns false for a non-ObjectId string", () => {
    expect(isValidObjectId("not-an-id")).toBe(false);
  });

  it("returns false for non-string inputs", () => {
    expect(isValidObjectId(undefined)).toBe(false);
    expect(isValidObjectId(null)).toBe(false);
    expect(isValidObjectId(123)).toBe(false);
    expect(isValidObjectId({})).toBe(false);
  });
});

describe("isValidContext", () => {
  it("returns true when reason is a non-empty string", () => {
    expect(isValidContext({ reason: "Performance review" })).toBe(true);
  });

  it("returns true when goal is a non-empty string", () => {
    expect(isValidContext({ goal: "Ask for promotion" })).toBe(true);
  });

  it("returns true when either reason or goal is populated", () => {
    expect(isValidContext({ place: "Office", reason: "Sync" })).toBe(true);
  });

  it("returns false when both reason and goal are missing", () => {
    expect(isValidContext({ place: "Office" })).toBe(false);
  });

  it("returns false when reason and goal are empty strings", () => {
    expect(isValidContext({ reason: "   ", goal: "" })).toBe(false);
  });

  it("returns false for null / non-object inputs", () => {
    expect(isValidContext(null)).toBe(false);
    expect(isValidContext(undefined)).toBe(false);
    expect(isValidContext("string")).toBe(false);
    expect(isValidContext([])).toBe(false);
  });
});

describe("validateMessageInput", () => {
  it("accepts a normal message", () => {
    const result = validateMessageInput("Hello there");
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.value).toBe("Hello there");
  });

  it("rejects empty strings", () => {
    const result = validateMessageInput("");
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.status).toBe(400);
  });

  it("rejects whitespace-only strings", () => {
    const result = validateMessageInput("   ");
    expect(result.valid).toBe(false);
  });

  it("rejects non-string types", () => {
    expect(validateMessageInput(undefined).valid).toBe(false);
    expect(validateMessageInput(null).valid).toBe(false);
    expect(validateMessageInput(123).valid).toBe(false);
    expect(validateMessageInput({}).valid).toBe(false);
  });

  it("accepts messages at the maximum length boundary", () => {
    const result = validateMessageInput("a".repeat(MAX_MESSAGE_LENGTH));
    expect(result.valid).toBe(true);
  });

  it("rejects messages longer than the maximum length", () => {
    const result = validateMessageInput("a".repeat(MAX_MESSAGE_LENGTH + 1));
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.status).toBe(400);
      expect(result.message).toContain("maximum length");
    }
  });
});
