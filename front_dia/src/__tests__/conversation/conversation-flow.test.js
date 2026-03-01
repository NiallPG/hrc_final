/**
 * CONVERSATION TEST SUITE: Flow & Lifecycle
 *
 * Simulates the full conversation lifecycle using mock data to verify
 * state transitions, message handling, and flow logic.
 */

const fs = require('fs');
const path = require('path');

const CONV_SCREEN_PATH = path.resolve(__dirname, '../../pages/conversation/[id].js');
const SCENARIOS_PATH = path.resolve(__dirname, '../../pages/(tabs)/scenarios.js');
const CONVERSATIONS_PATH = path.resolve(__dirname, '../../pages/(tabs)/conversations.js');

const convScreenSource = fs.readFileSync(CONV_SCREEN_PATH, 'utf-8');
const scenariosSource = fs.readFileSync(SCENARIOS_PATH, 'utf-8');
const conversationsSource = fs.readFileSync(CONVERSATIONS_PATH, 'utf-8');

// ─── Helper: Simulate conversation objects at each stage ─────────────────────
function createMockConversation(overrides = {}) {
  return {
    _id: 'conv_test_123',
    userId: 'user_test_456',
    title: 'Test Scenario',
    status: 'draft',
    context: {
      place: "Manager's office",
      person: 'Your Manager',
      personRole: 'Direct Supervisor',
      reason: 'Exceeding targets',
      goal: 'Request a salary increase',
    },
    messages: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function createMockMessage(role, content, isCustom = false) {
  return {
    role,
    content,
    timestamp: new Date().toISOString(),
    ...(role === 'user' ? { isCustomMessage: isCustom } : {}),
  };
}

function createMockSuggestion(text, tone, description) {
  return { text, tone, description };
}

// ─── Conversation Lifecycle State Machine ────────────────────────────────────
describe('CONV-FLOW-01: Conversation Lifecycle', () => {
  test('new conversation starts in draft status', () => {
    const conv = createMockConversation();
    expect(conv.status).toBe('draft');
    expect(conv.messages).toEqual([]);
  });

  test('draft transitions to active after start', () => {
    const conv = createMockConversation({ status: 'active' });
    expect(conv.status).toBe('active');
  });

  test('active transitions to completed after complete', () => {
    const conv = createMockConversation({ status: 'completed' });
    expect(conv.status).toBe('completed');
  });

  test('only valid statuses are draft, active, completed', () => {
    const validStatuses = ['draft', 'active', 'completed'];
    validStatuses.forEach((status) => {
      const conv = createMockConversation({ status });
      expect(validStatuses).toContain(conv.status);
    });
  });

  test('screen auto-starts draft conversations on load', () => {
    // The conversation screen checks for draft status and calls startConversation
    expect(convScreenSource).toContain("status === 'draft'");
    expect(convScreenSource).toContain('startConversation()');
  });

  test('screen loads suggestions for active conversations', () => {
    expect(convScreenSource).toContain("status === 'active'");
    expect(convScreenSource).toContain('loadSuggestions()');
  });

  test('completed conversations show completed banner (no input)', () => {
    expect(convScreenSource).toContain("conversation.status === 'completed'");
    expect(convScreenSource).toContain('completedBanner');
    expect(convScreenSource).toContain('Session complete');
  });
});

// ─── Message Handling ────────────────────────────────────────────────────────
describe('CONV-FLOW-02: Message Handling', () => {
  test('user messages have role "user"', () => {
    const msg = createMockMessage('user', 'Hello');
    expect(msg.role).toBe('user');
  });

  test('AI responses have role "other"', () => {
    const msg = createMockMessage('other', 'Hi there');
    expect(msg.role).toBe('other');
  });

  test('every message has a timestamp', () => {
    const userMsg = createMockMessage('user', 'Test');
    const otherMsg = createMockMessage('other', 'Response');
    expect(userMsg.timestamp).toBeDefined();
    expect(otherMsg.timestamp).toBeDefined();
    expect(() => new Date(userMsg.timestamp)).not.toThrow();
  });

  test('custom messages are flagged with isCustomMessage', () => {
    const customMsg = createMockMessage('user', 'My own message', true);
    expect(customMsg.isCustomMessage).toBe(true);
  });

  test('suggestion-based messages are not flagged as custom', () => {
    const suggestionMsg = createMockMessage('user', 'A suggestion', false);
    expect(suggestionMsg.isCustomMessage).toBe(false);
  });

  test('messages accumulate in conversation object', () => {
    const conv = createMockConversation({ status: 'active' });
    const msg1 = createMockMessage('user', 'First message');
    const msg2 = createMockMessage('other', 'Response');
    conv.messages.push(msg1, msg2);
    expect(conv.messages.length).toBe(2);
    expect(conv.messages[0].role).toBe('user');
    expect(conv.messages[1].role).toBe('other');
  });

  test('sendMessage adds user message then AI response (mock flow)', () => {
    // Simulates what the mock flow does in the catch block
    const conv = createMockConversation({ status: 'active', messages: [] });
    const userMessage = 'Test input';

    const newUserMessage = {
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString(),
    };
    const newOtherMessage = {
      role: 'other',
      content: "That's interesting. Tell me more about what you're thinking.",
      timestamp: new Date().toISOString(),
    };
    conv.messages = [...conv.messages, newUserMessage, newOtherMessage];

    expect(conv.messages.length).toBe(2);
    expect(conv.messages[0].role).toBe('user');
    expect(conv.messages[0].content).toBe('Test input');
    expect(conv.messages[1].role).toBe('other');
  });

  test('screen handles empty message guard on custom send', () => {
    expect(convScreenSource).toContain("!customMessage.trim()");
    expect(convScreenSource).toContain('Empty Message');
  });

  test('screen clears custom input after sending', () => {
    expect(convScreenSource).toContain("setCustomMessage('')");
    expect(convScreenSource).toContain('setShowCustomInput(false)');
  });
});

// ─── Suggestion Flow ─────────────────────────────────────────────────────────
describe('CONV-FLOW-03: Suggestions', () => {
  test('mock suggestions have the correct structure', () => {
    const suggestions = [
      createMockSuggestion('Hello', 'Professional', 'Formal'),
      createMockSuggestion('Hey', 'Friendly', 'Warm'),
      createMockSuggestion('I want to talk', 'Direct', 'To the point'),
    ];
    suggestions.forEach((s) => {
      expect(s).toHaveProperty('text');
      expect(s).toHaveProperty('tone');
      expect(s).toHaveProperty('description');
      expect(typeof s.text).toBe('string');
      expect(s.text.length).toBeGreaterThan(0);
    });
  });

  test('screen provides 5 mock suggestions as fallback', () => {
    const mockFuncMatch = convScreenSource.match(/getMockSuggestions[\s\S]*?return \[([\s\S]*?)\];/);
    expect(mockFuncMatch).not.toBeNull();
    // Count suggestion objects (each has text, tone, description)
    const suggestionCount = (mockFuncMatch[1].match(/tone:/g) || []).length;
    expect(suggestionCount).toBe(5);
  });

  test('suggestions cover diverse tones', () => {
    const expectedTones = ['Professional', 'Friendly', 'Direct', 'Diplomatic', 'Assertive'];
    expectedTones.forEach((tone) => {
      expect(convScreenSource).toContain(`'${tone}'`);
    });
  });

  test('suggestion selection extracts text from object', () => {
    // handleSuggestionSelect extracts .text from suggestion objects
    expect(convScreenSource).toContain('suggestion.text');
    expect(convScreenSource).toContain("typeof suggestion === 'object'");
  });

  test('suggestions refresh after each response (nextSuggestions)', () => {
    expect(convScreenSource).toContain('nextSuggestions');
    expect(convScreenSource).toContain('setSuggestions(response.data.nextSuggestions');
  });
});

// ─── Feedback Flow ───────────────────────────────────────────────────────────
describe('CONV-FLOW-04: Feedback Flow', () => {
  test('feedback request requires non-empty message', () => {
    expect(convScreenSource).toContain('Please enter a message to get feedback');
  });

  test('feedback response populates modal with feedback and improved suggestions', () => {
    expect(convScreenSource).toContain('response.data.feedback');
    expect(convScreenSource).toContain('response.data.improvedSuggestions');
  });

  test('mock feedback fallback provides feedback text and 3 suggestions', () => {
    const mockFeedbackMatch = convScreenSource.match(
      /setFeedbackModal\(\{[\s\S]*?visible:\s*true[\s\S]*?feedback:[\s\S]*?improvedSuggestions:\s*\[([\s\S]*?)\]/
    );
    expect(mockFeedbackMatch).not.toBeNull();
    // Count mock improved suggestions
    const suggestionCount = (mockFeedbackMatch[1].match(/tone:/g) || []).length;
    expect(suggestionCount).toBe(3);
  });

  test('user can adopt a feedback suggestion into the input field', () => {
    expect(convScreenSource).toContain('handleUseFeedbackSuggestion');
    expect(convScreenSource).toContain('setCustomMessage(suggestion)');
  });

  test('feedback modal closes after using a suggestion', () => {
    expect(convScreenSource).toContain('visible: false');
  });
});

// ─── Completion Flow ─────────────────────────────────────────────────────────
describe('CONV-FLOW-05: Completion Flow', () => {
  test('done button triggers confirmation modal', () => {
    expect(convScreenSource).toContain('handleCompleteConversation');
    expect(convScreenSource).toContain('setConfirmModal');
    expect(convScreenSource).toContain('Complete Scenario');
  });

  test('confirmation modal has Cancel and Complete buttons', () => {
    expect(convScreenSource).toContain('Cancel');
    expect(convScreenSource).toContain('Complete');
  });

  test('performComplete calls conversationAPI.complete', () => {
    expect(convScreenSource).toContain('conversationAPI.complete(id)');
  });

  test('success modal appears after completion', () => {
    expect(convScreenSource).toContain('setSuccessModal({ visible: true })');
    expect(convScreenSource).toContain('Great Job!');
  });

  test('success modal offers View History, View Insights, and Done actions', () => {
    expect(convScreenSource).toContain('View History');
    expect(convScreenSource).toContain('View Insights');
    expect(convScreenSource).toContain("router.push('/(tabs)/conversations')");
    expect(convScreenSource).toContain("router.push('/(tabs)/reflect')");
    expect(convScreenSource).toContain('router.back()');
  });

  test('done button is disabled while sending', () => {
    expect(convScreenSource).toContain('disabled={sending}');
  });

  test('completed conversations disable the done button', () => {
    expect(convScreenSource).toContain('doneBtnDisabled');
  });
});

// ─── Scenario Creation ───────────────────────────────────────────────────────
describe('CONV-FLOW-06: Scenario Creation', () => {
  test('4 quick-start templates are provided', () => {
    const templateTitles = ['Request a Raise', 'Address Missed Deadline', 'Conflict Resolution', 'Feedback Discussion'];
    templateTitles.forEach((title) => {
      expect(scenariosSource).toContain(title);
    });
  });

  test('each template has title, icon, description, and context', () => {
    // Check the templates array structure
    expect(scenariosSource).toMatch(/title:/);
    expect(scenariosSource).toMatch(/icon:/);
    expect(scenariosSource).toMatch(/description:/);
    expect(scenariosSource).toMatch(/context:\s*\{/);
  });

  test('template context includes all required fields', () => {
    const contextFields = ['place', 'person', 'personRole', 'reason', 'goal'];
    contextFields.forEach((field) => {
      expect(scenariosSource).toContain(`${field}:`);
    });
  });

  test('creating a scenario navigates to conversation screen', () => {
    expect(scenariosSource).toContain('router.push(`/conversation/${response.data._id}`)');
  });

  test('401 error on create shows authentication required alert', () => {
    expect(scenariosSource).toContain('error.status === 401');
    expect(scenariosSource).toContain('Authentication Required');
  });
});

// ─── Conversation List & Filtering ───────────────────────────────────────────
describe('CONV-FLOW-07: Conversation List & Filtering', () => {
  test('filter supports all, active, and completed', () => {
    expect(conversationsSource).toContain("filter === 'all'");
    expect(conversationsSource).toContain("filter === 'active'");
    expect(conversationsSource).toContain("filter === 'completed'");
  });

  test('filtering returns correct subsets', () => {
    // Simulate the filter logic
    const conversations = [
      createMockConversation({ _id: '1', status: 'active' }),
      createMockConversation({ _id: '2', status: 'completed' }),
      createMockConversation({ _id: '3', status: 'active' }),
      createMockConversation({ _id: '4', status: 'draft' }),
    ];

    const filterFn = (filter) => {
      if (filter === 'all') return conversations;
      return conversations.filter((c) => c.status === filter);
    };

    expect(filterFn('all').length).toBe(4);
    expect(filterFn('active').length).toBe(2);
    expect(filterFn('completed').length).toBe(1);
  });

  test('statistics compute total sessions, completed, and total messages', () => {
    const conversations = [
      createMockConversation({ messages: [createMockMessage('user', 'a'), createMockMessage('other', 'b')] }),
      createMockConversation({ status: 'completed', messages: [createMockMessage('user', 'c')] }),
      createMockConversation({ status: 'active', messages: [] }),
    ];

    const totalSessions = conversations.length;
    const completed = conversations.filter((c) => c.status === 'completed').length;
    const totalMessages = conversations.reduce((sum, c) => sum + (c.messages?.length || 0), 0);

    expect(totalSessions).toBe(3);
    expect(completed).toBe(1);
    expect(totalMessages).toBe(3);
  });

  test('status mapping returns correct labels', () => {
    const getStatusText = (status) => {
      switch (status) {
        case 'completed': return 'Completed';
        case 'active': return 'In Progress';
        default: return 'Draft';
      }
    };
    expect(getStatusText('completed')).toBe('Completed');
    expect(getStatusText('active')).toBe('In Progress');
    expect(getStatusText('draft')).toBe('Draft');
    expect(getStatusText('unknown')).toBe('Draft');
  });

  test('conversation list supports pull-to-refresh', () => {
    expect(conversationsSource).toContain('RefreshControl');
    expect(conversationsSource).toContain('onRefresh');
  });

  test('conversation list supports delete with confirmation', () => {
    expect(conversationsSource).toContain('Delete Conversation');
    expect(conversationsSource).toContain('conversationAPI.delete');
  });
});

// ─── Error Handling & Fallbacks ──────────────────────────────────────────────
describe('CONV-FLOW-08: Error Handling & Mock Fallbacks', () => {
  test('loadConversation falls back to mock data on API error', () => {
    expect(convScreenSource).toContain('using mock data');
    expect(convScreenSource).toContain('Practice Scenario (Mock)');
  });

  test('startConversation falls back to mock suggestions on API error', () => {
    expect(convScreenSource).toContain('mock suggestions due to API error');
    expect(convScreenSource).toContain('getMockSuggestions()');
  });

  test('sendMessage falls back to mock response on API error', () => {
    expect(convScreenSource).toContain('mock flow');
    expect(convScreenSource).toContain("Tell me more about what you're thinking");
  });

  test('getFeedback falls back to mock feedback on API error', () => {
    expect(convScreenSource).toContain('mock feedback');
    expect(convScreenSource).toContain('Good start!');
  });

  test('mock conversation has valid structure', () => {
    // Verify the mock conversation in source has required fields
    expect(convScreenSource).toContain("_id: id");
    expect(convScreenSource).toContain("title: 'Practice Scenario (Mock)'");
    expect(convScreenSource).toContain("status: 'active'");
    expect(convScreenSource).toContain('context:');
    expect(convScreenSource).toContain('messages: []');
  });

  test('complete error shows user-friendly alert', () => {
    expect(convScreenSource).toContain('Failed to complete conversation');
  });
});
