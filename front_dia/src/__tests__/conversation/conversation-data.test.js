/**
 * CONVERSATION TEST SUITE: Data Validation
 *
 * Validates the shape and integrity of all conversation-related data
 * structures: conversations, messages, suggestions, context, and analysis.
 */

// ─── Schema Validators ──────────────────────────────────────────────────────
function validateConversation(conv) {
  const errors = [];
  if (!conv._id) errors.push('missing _id');
  if (!['draft', 'active', 'completed'].includes(conv.status)) errors.push(`invalid status: ${conv.status}`);
  if (typeof conv.title !== 'string' || conv.title.length === 0) errors.push('missing or empty title');
  if (!conv.context || typeof conv.context !== 'object') errors.push('missing context object');
  if (!Array.isArray(conv.messages)) errors.push('messages must be an array');
  if (!conv.createdAt) errors.push('missing createdAt');
  if (!conv.updatedAt) errors.push('missing updatedAt');
  return errors;
}

function validateContext(ctx) {
  const errors = [];
  const required = ['place', 'person', 'personRole', 'reason', 'goal'];
  required.forEach((field) => {
    if (!ctx[field] || typeof ctx[field] !== 'string') errors.push(`missing or invalid context.${field}`);
  });
  return errors;
}

function validateMessage(msg) {
  const errors = [];
  if (!['user', 'other'].includes(msg.role)) errors.push(`invalid role: ${msg.role}`);
  if (typeof msg.content !== 'string' || msg.content.length === 0) errors.push('missing or empty content');
  if (!msg.timestamp) errors.push('missing timestamp');
  return errors;
}

function validateSuggestion(sug) {
  const errors = [];
  if (typeof sug.text !== 'string' || sug.text.length === 0) errors.push('missing or empty text');
  if (typeof sug.tone !== 'string' || sug.tone.length === 0) errors.push('missing or empty tone');
  if (typeof sug.description !== 'string') errors.push('missing description');
  return errors;
}

function validateFeedbackResponse(feedback) {
  const errors = [];
  if (typeof feedback.feedback !== 'string' || feedback.feedback.length === 0) errors.push('missing feedback text');
  if (!Array.isArray(feedback.improvedSuggestions)) errors.push('improvedSuggestions must be an array');
  return errors;
}

function validateAnalysis(analysis) {
  const errors = [];
  if (typeof analysis.overallScore !== 'number') errors.push('missing overallScore');
  if (analysis.overallScore < 0 || analysis.overallScore > 10) errors.push('overallScore must be 0-10');
  if (!analysis.frameworkScores) errors.push('missing frameworkScores');
  if (!analysis.developmentalStage) errors.push('missing developmentalStage');
  if (!Array.isArray(analysis.strengths)) errors.push('strengths must be an array');
  if (!Array.isArray(analysis.areasForImprovement)) errors.push('areasForImprovement must be an array');
  return errors;
}

// ─── Conversation Object Validation ──────────────────────────────────────────
describe('CONV-DATA-01: Conversation Object Shape', () => {
  test('valid conversation passes validation', () => {
    const conv = {
      _id: 'conv_123',
      userId: 'user_456',
      title: 'Test Scenario',
      status: 'active',
      context: {
        place: "Manager's office",
        person: 'Manager',
        personRole: 'Supervisor',
        reason: 'Performance review',
        goal: 'Get feedback',
      },
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    expect(validateConversation(conv)).toEqual([]);
  });

  test('rejects conversation without _id', () => {
    const conv = { title: 'No ID', status: 'draft', context: {}, messages: [], createdAt: 'x', updatedAt: 'x' };
    expect(validateConversation(conv)).toContain('missing _id');
  });

  test('rejects conversation with invalid status', () => {
    const conv = { _id: '1', title: 'Bad', status: 'invalid', context: {}, messages: [], createdAt: 'x', updatedAt: 'x' };
    const errors = validateConversation(conv);
    expect(errors.some((e) => e.includes('invalid status'))).toBe(true);
  });

  test('rejects conversation without messages array', () => {
    const conv = { _id: '1', title: 'T', status: 'draft', context: {}, createdAt: 'x', updatedAt: 'x' };
    expect(validateConversation(conv)).toContain('messages must be an array');
  });

  test('rejects conversation without title', () => {
    const conv = { _id: '1', title: '', status: 'draft', context: {}, messages: [], createdAt: 'x', updatedAt: 'x' };
    expect(validateConversation(conv)).toContain('missing or empty title');
  });
});

// ─── Context Object Validation ───────────────────────────────────────────────
describe('CONV-DATA-02: Context Object Shape', () => {
  test('valid context passes validation', () => {
    const ctx = {
      place: "Manager's office",
      person: 'Manager',
      personRole: 'Supervisor',
      reason: 'Quarterly review',
      goal: 'Discuss performance',
    };
    expect(validateContext(ctx)).toEqual([]);
  });

  test('context with optional additionalInfo is still valid', () => {
    const ctx = {
      place: 'Office',
      person: 'Boss',
      personRole: 'Manager',
      reason: 'Check-in',
      goal: 'Alignment',
      additionalInfo: 'Meeting rescheduled from last week',
    };
    expect(validateContext(ctx)).toEqual([]);
  });

  test('rejects context missing required fields', () => {
    const ctx = { place: 'Office' };
    const errors = validateContext(ctx);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.includes('person'))).toBe(true);
    expect(errors.some((e) => e.includes('goal'))).toBe(true);
  });
});

// ─── Message Object Validation ───────────────────────────────────────────────
describe('CONV-DATA-03: Message Object Shape', () => {
  test('valid user message passes validation', () => {
    const msg = { role: 'user', content: 'Hello', timestamp: new Date().toISOString() };
    expect(validateMessage(msg)).toEqual([]);
  });

  test('valid AI message passes validation', () => {
    const msg = { role: 'other', content: 'Response', timestamp: new Date().toISOString() };
    expect(validateMessage(msg)).toEqual([]);
  });

  test('rejects message with invalid role', () => {
    const msg = { role: 'admin', content: 'Test', timestamp: 'now' };
    expect(validateMessage(msg)).toContain('invalid role: admin');
  });

  test('rejects message with empty content', () => {
    const msg = { role: 'user', content: '', timestamp: 'now' };
    expect(validateMessage(msg)).toContain('missing or empty content');
  });

  test('rejects message without timestamp', () => {
    const msg = { role: 'user', content: 'Hello' };
    expect(validateMessage(msg)).toContain('missing timestamp');
  });

  test('message timestamps are valid ISO strings', () => {
    const ts = new Date().toISOString();
    const parsed = new Date(ts);
    expect(parsed.toISOString()).toBe(ts);
  });
});

// ─── Suggestion Object Validation ────────────────────────────────────────────
describe('CONV-DATA-04: Suggestion Object Shape', () => {
  test('valid suggestion passes validation', () => {
    const sug = { text: 'Hello', tone: 'Professional', description: 'Formal' };
    expect(validateSuggestion(sug)).toEqual([]);
  });

  test('rejects suggestion without text', () => {
    const sug = { text: '', tone: 'Friendly', description: 'Warm' };
    expect(validateSuggestion(sug)).toContain('missing or empty text');
  });

  test('rejects suggestion without tone', () => {
    const sug = { text: 'Hello', tone: '', description: 'None' };
    expect(validateSuggestion(sug)).toContain('missing or empty tone');
  });

  test('recognized tones match expected set', () => {
    const expectedTones = ['Professional', 'Friendly', 'Direct', 'Diplomatic', 'Assertive'];
    const mockSuggestions = expectedTones.map((tone) => ({
      text: `Text for ${tone}`,
      tone,
      description: `Desc for ${tone}`,
    }));
    mockSuggestions.forEach((s) => {
      expect(validateSuggestion(s)).toEqual([]);
      expect(expectedTones).toContain(s.tone);
    });
  });
});

// ─── Feedback Response Validation ────────────────────────────────────────────
describe('CONV-DATA-05: Feedback Response Shape', () => {
  test('valid feedback response passes validation', () => {
    const fb = {
      feedback: 'Good approach, but consider being more specific.',
      improvedSuggestions: [
        { text: 'Improved version', tone: 'Professional', description: 'Better' },
      ],
    };
    expect(validateFeedbackResponse(fb)).toEqual([]);
  });

  test('rejects feedback without feedback text', () => {
    const fb = { feedback: '', improvedSuggestions: [] };
    expect(validateFeedbackResponse(fb)).toContain('missing feedback text');
  });

  test('rejects feedback without improvedSuggestions array', () => {
    const fb = { feedback: 'Good' };
    expect(validateFeedbackResponse(fb)).toContain('improvedSuggestions must be an array');
  });

  test('improved suggestions within feedback pass suggestion validation', () => {
    const fb = {
      feedback: 'Try this instead',
      improvedSuggestions: [
        { text: 'Revision 1', tone: 'Direct', description: 'Straightforward' },
        { text: 'Revision 2', tone: 'Friendly', description: 'Approachable' },
      ],
    };
    fb.improvedSuggestions.forEach((s) => {
      expect(validateSuggestion(s)).toEqual([]);
    });
  });
});

// ─── Analysis Object Validation ──────────────────────────────────────────────
describe('CONV-DATA-06: Analysis Object Shape', () => {
  test('valid analysis passes validation', () => {
    const analysis = {
      overallScore: 7,
      frameworkScores: { peakStorytelling: 6, flowProcess: 8, behaviorOverTime: 7 },
      developmentalStage: { stage: 3, name: 'Synthesizing', description: 'Ability to integrate...' },
      summary: 'Good conversation overall.',
      strengths: ['Clear communication', 'Active listening'],
      areasForImprovement: ['Assertiveness', 'Handling tension'],
      keyMoments: [],
    };
    expect(validateAnalysis(analysis)).toEqual([]);
  });

  test('rejects analysis with score out of range', () => {
    const analysis = {
      overallScore: 15,
      frameworkScores: {},
      developmentalStage: {},
      strengths: [],
      areasForImprovement: [],
    };
    expect(validateAnalysis(analysis)).toContain('overallScore must be 0-10');
  });

  test('rejects analysis without frameworkScores', () => {
    const analysis = {
      overallScore: 5,
      developmentalStage: {},
      strengths: [],
      areasForImprovement: [],
    };
    expect(validateAnalysis(analysis)).toContain('missing frameworkScores');
  });

  test('analysis developmental stage has required fields', () => {
    const stage = { stage: 3, name: 'Synthesizing', description: 'Integration ability' };
    expect(stage.stage).toBeGreaterThanOrEqual(1);
    expect(stage.stage).toBeLessThanOrEqual(5);
    expect(typeof stage.name).toBe('string');
    expect(typeof stage.description).toBe('string');
  });

  test('framework scores are all numeric', () => {
    const scores = { peakStorytelling: 6, flowProcess: 8, behaviorOverTime: 7 };
    Object.values(scores).forEach((score) => {
      expect(typeof score).toBe('number');
      expect(score).toBeGreaterThanOrEqual(0);
    });
  });
});

// ─── Multi-turn Conversation Simulation ──────────────────────────────────────
describe('CONV-DATA-07: Multi-turn Conversation Simulation', () => {
  test('5-turn conversation maintains data integrity', () => {
    const conv = {
      _id: 'sim_001',
      title: 'Salary Negotiation',
      status: 'active',
      context: {
        place: 'Office',
        person: 'Manager',
        personRole: 'Supervisor',
        reason: 'Exceeded targets by 20%',
        goal: 'Negotiate a raise',
      },
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const turns = [
      { user: "I'd like to discuss my compensation.", ai: 'Sure, what did you have in mind?' },
      { user: "I've exceeded my targets by 20% this year.", ai: "That's a strong performance." },
      { user: 'I believe a 15% raise is fair.', ai: "Let me review the team's budget." },
      { user: 'I can provide documentation of my results.', ai: "That would be helpful." },
      { user: 'When can we follow up?', ai: "Let's revisit next week." },
    ];

    turns.forEach(({ user, ai }) => {
      conv.messages.push(
        { role: 'user', content: user, timestamp: new Date().toISOString() },
        { role: 'other', content: ai, timestamp: new Date().toISOString() }
      );
    });

    // Verify
    expect(conv.messages.length).toBe(10); // 5 turns × 2 messages
    expect(validateConversation(conv)).toEqual([]);
    conv.messages.forEach((msg) => {
      expect(validateMessage(msg)).toEqual([]);
    });

    // Alternating roles
    for (let i = 0; i < conv.messages.length; i++) {
      expect(conv.messages[i].role).toBe(i % 2 === 0 ? 'user' : 'other');
    }
  });

  test('conversation completion preserves all messages', () => {
    const conv = {
      _id: 'sim_002',
      title: 'Completed Scenario',
      status: 'active',
      context: { place: 'Room', person: 'Person', personRole: 'Role', reason: 'R', goal: 'G' },
      messages: [
        { role: 'user', content: 'First', timestamp: new Date().toISOString() },
        { role: 'other', content: 'Response', timestamp: new Date().toISOString() },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const messagesBefore = conv.messages.length;
    conv.status = 'completed';
    conv.updatedAt = new Date().toISOString();

    expect(conv.status).toBe('completed');
    expect(conv.messages.length).toBe(messagesBefore);
    expect(validateConversation(conv)).toEqual([]);
  });

  test('conversation with rating and notes after completion', () => {
    const conv = {
      _id: 'sim_003',
      title: 'Reviewed Scenario',
      status: 'completed',
      context: { place: 'Room', person: 'Person', personRole: 'Role', reason: 'R', goal: 'G' },
      messages: [
        { role: 'user', content: 'Test', timestamp: new Date().toISOString() },
        { role: 'other', content: 'Reply', timestamp: new Date().toISOString() },
      ],
      rating: 4,
      notes: 'I felt more confident this time.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    expect(validateConversation(conv)).toEqual([]);
    expect(conv.rating).toBeGreaterThanOrEqual(1);
    expect(conv.rating).toBeLessThanOrEqual(5);
    expect(typeof conv.notes).toBe('string');
    expect(conv.notes.length).toBeGreaterThan(0);
  });
});
