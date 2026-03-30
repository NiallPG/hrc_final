/**
 * Jest manual mock for the 'openai' package.
 * Loaded automatically when any test calls jest.mock('openai').
 *
 * chat.completions.create defaults to returning a suggestions-shaped JSON.
 * Override with mockResolvedValueOnce in individual tests for other shapes.
 */

const mockChatCompletionsCreate = jest.fn().mockResolvedValue({
  choices: [
    {
      message: {
        content: JSON.stringify({
          suggestions: [
            {
              text: "Mock suggestion 1",
              archetype: "Hero",
              description: "A mock description",
              storytellingLayer: "Current",
            },
            {
              text: "Mock suggestion 2",
              archetype: "Sage",
              description: "Another mock description",
              storytellingLayer: "Past",
            },
            {
              text: "Mock suggestion 3",
              archetype: "Caregiver",
              description: "Yet another mock description",
              storytellingLayer: "Future",
            },
            {
              text: "Mock suggestion 4",
              archetype: "Ruler",
              description: "A fourth mock description",
              storytellingLayer: "Current",
            },
          ],
        }),
      },
    },
  ],
});

const mockEmbeddingsCreate = jest.fn().mockResolvedValue({
  data: [{ embedding: new Array(1536).fill(0.1) }],
});

export default class OpenAI {
  chat = { completions: { create: mockChatCompletionsCreate } };
  embeddings = { create: mockEmbeddingsCreate };
  constructor(_options?: { apiKey?: string; [key: string]: any }) {}
}
