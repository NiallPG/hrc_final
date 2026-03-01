/**
 * CONVERSATION TEST SUITE: API Contract
 *
 * Verifies that the conversation API layer has the correct methods,
 * endpoint configuration, and HTTP verb usage for the full lifecycle.
 */

const fs = require('fs');
const path = require('path');

const API_SERVICE_PATH = path.resolve(__dirname, '../../services/api.js');
const API_CONFIG_PATH = path.resolve(__dirname, '../../config/api.js');

const apiSource = fs.readFileSync(API_SERVICE_PATH, 'utf-8');
const configSource = fs.readFileSync(API_CONFIG_PATH, 'utf-8');

// ─── conversationAPI Methods ─────────────────────────────────────────────────
describe('CONV-API-01: conversationAPI Methods Exist', () => {
  const requiredMethods = [
    'create',
    'getAll',
    'getById',
    'start',
    'respond',
    'getFeedback',
    'complete',
    'delete',
    'end',
    'addNotes',
    'addRating',
    'analyze',
    'compare',
  ];

  requiredMethods.forEach((method) => {
    test(`conversationAPI.${method} is defined`, () => {
      const pattern = new RegExp(`${method}:\\s*async`);
      expect(apiSource).toMatch(pattern);
    });
  });
});

// ─── HTTP Verb Correctness ───────────────────────────────────────────────────
describe('CONV-API-02: HTTP Verb Usage', () => {
  test('create uses POST', () => {
    expect(apiSource).toMatch(/create:.*apiClient\.post\(API_ENDPOINTS\.CONVERSATIONS\.BASE/s);
  });

  test('getAll uses GET', () => {
    expect(apiSource).toMatch(/getAll:.*apiClient\.get\(API_ENDPOINTS\.CONVERSATIONS\.BASE/s);
  });

  test('getById uses GET', () => {
    expect(apiSource).toMatch(/getById:.*apiClient\.get\(API_ENDPOINTS\.CONVERSATIONS\.BY_ID/s);
  });

  test('start uses POST', () => {
    expect(apiSource).toMatch(/start:.*apiClient\.post\(API_ENDPOINTS\.CONVERSATIONS\.START/s);
  });

  test('respond uses POST (sends message body)', () => {
    expect(apiSource).toMatch(/respond:.*apiClient\.post\(API_ENDPOINTS\.CONVERSATIONS\.RESPOND/s);
  });

  test('getFeedback uses POST', () => {
    expect(apiSource).toMatch(/getFeedback:.*apiClient\.post\(API_ENDPOINTS\.CONVERSATIONS\.FEEDBACK/s);
  });

  test('complete uses PATCH (partial update)', () => {
    expect(apiSource).toMatch(/complete:.*apiClient\.patch\(API_ENDPOINTS\.CONVERSATIONS\.COMPLETE/s);
  });

  test('delete uses DELETE', () => {
    expect(apiSource).toMatch(/delete:.*apiClient\.delete\(API_ENDPOINTS\.CONVERSATIONS\.BY_ID/s);
  });

  test('addNotes uses PATCH', () => {
    expect(apiSource).toMatch(/addNotes:.*apiClient\.patch\(API_ENDPOINTS\.CONVERSATIONS\.NOTES/s);
  });

  test('addRating uses PATCH', () => {
    expect(apiSource).toMatch(/addRating:.*apiClient\.patch\(API_ENDPOINTS\.CONVERSATIONS\.RATING/s);
  });

  test('analyze uses POST', () => {
    expect(apiSource).toMatch(/analyze:.*apiClient\.post\(API_ENDPOINTS\.CONVERSATIONS\.ANALYZE/s);
  });

  test('compare uses POST with two conversation IDs', () => {
    expect(apiSource).toMatch(/compare:.*apiClient\.post\(API_ENDPOINTS\.CONVERSATIONS\.COMPARE/s);
    expect(apiSource).toContain('conversationIdA');
    expect(apiSource).toContain('conversationIdB');
  });
});

// ─── Endpoint Configuration ──────────────────────────────────────────────────
describe('CONV-API-03: Endpoint Paths', () => {
  test('base conversations endpoint is /conversations', () => {
    expect(configSource).toMatch(/BASE:\s*["']\/conversations["']/);
  });

  test('start endpoint includes /start suffix', () => {
    expect(configSource).toContain('/start`');
  });

  test('respond endpoint includes /respond suffix', () => {
    expect(configSource).toContain('/respond`');
  });

  test('feedback endpoint includes /feedback suffix', () => {
    expect(configSource).toContain('/feedback`');
  });

  test('complete endpoint includes /complete suffix', () => {
    expect(configSource).toContain('/complete`');
  });

  test('notes endpoint includes /notes suffix', () => {
    expect(configSource).toContain('/notes`');
  });

  test('rating endpoint includes /rating suffix', () => {
    expect(configSource).toContain('/rating`');
  });

  test('analyze endpoint includes /analyze suffix', () => {
    expect(configSource).toContain('/analyze`');
  });

  test('compare endpoint is /conversations/compare (not dynamic)', () => {
    expect(configSource).toMatch(/COMPARE:\s*["']\/conversations\/compare["']/);
  });
});

// ─── Request Body Shape ──────────────────────────────────────────────────────
describe('CONV-API-04: Request Body Structure', () => {
  test('respond sends message and isCustomMessage flag', () => {
    expect(apiSource).toContain('message,');
    expect(apiSource).toContain('isCustomMessage');
  });

  test('getFeedback sends message in body', () => {
    // The feedback call sends { message }
    const feedbackSection = apiSource.match(/getFeedback:[\s\S]*?(?=\n\s*\w+:|\n\s*};)/);
    expect(feedbackSection).not.toBeNull();
    expect(feedbackSection[0]).toContain('message');
  });

  test('addNotes sends notes in body', () => {
    expect(apiSource).toContain('{ notes }');
  });

  test('addRating sends rating in body', () => {
    expect(apiSource).toContain('{ rating }');
  });

  test('compare sends both conversation IDs in body', () => {
    expect(apiSource).toContain('conversationIdA');
    expect(apiSource).toContain('conversationIdB');
  });
});

// ─── Metrics API ─────────────────────────────────────────────────────────────
describe('CONV-API-05: Metrics API Methods', () => {
  const metricsMethods = ['getOverview', 'getActivity', 'getRatings', 'getProgress'];

  metricsMethods.forEach((method) => {
    test(`metricsAPI.${method} is defined`, () => {
      const pattern = new RegExp(`${method}:\\s*async`);
      expect(apiSource).toMatch(pattern);
    });
  });

  test('all metrics methods use GET', () => {
    expect(apiSource).toMatch(/getOverview:.*apiClient\.get/s);
    expect(apiSource).toMatch(/getActivity:.*apiClient\.get/s);
    expect(apiSource).toMatch(/getRatings:.*apiClient\.get/s);
    expect(apiSource).toMatch(/getProgress:.*apiClient\.get/s);
  });

  test('getActivity supports period and range parameters', () => {
    expect(apiSource).toContain('period');
    expect(apiSource).toContain('range');
  });
});
