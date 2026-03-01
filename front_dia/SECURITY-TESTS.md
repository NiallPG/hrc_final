# Dialogix Test Suites

## Quick Start

```bash
npm test                    # run ALL 190 tests
npm run test:security       # security tests only (65)
npm run test:conversation   # conversation tests only (125)
```

## Security Tests (`src/__tests__/security/`)

| Suite | File | What it covers |
|-------|------|----------------|
| Input Validation | `input-validation.security.test.js` | XSS, SQL injection, NoSQL injection payloads against validators |
| Auth & Tokens | `auth-security.test.js` | Secure storage, Bearer headers, 401 handling, session tamper detection |
| API Config | `api-config.security.test.js` | HTTPS, timeouts, path traversal, no hardcoded secrets |
| Source Code Scan | `source-code-scan.security.test.js` | Scans all files for AWS keys, JWTs, eval(), innerHTML, .env leaks |

## Conversation Tests (`src/__tests__/conversation/`)

| Suite | File | What it covers |
|-------|------|----------------|
| API Contract | `conversation-api.test.js` | All 13 API methods exist, correct HTTP verbs, endpoint paths, request bodies |
| Flow & Lifecycle | `conversation-flow.test.js` | draft→active→completed lifecycle, messages, suggestions, feedback, completion, filtering, error fallbacks |
| Data Validation | `conversation-data.test.js` | Schema validation for conversations, messages, suggestions, feedback, analysis; multi-turn simulation |

## Run a Single Suite

```bash
npx jest --verbose input-validation
npx jest --verbose conversation-flow
npx jest --verbose conversation-data
```

## Security Findings

- `SEC-INPUT-01`: Email regex allows HTML chars — backend must sanitize
- `SEC-API-01`: BASE_URL uses HTTP — must use HTTPS in production
