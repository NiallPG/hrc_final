# User API — Profile, Settings & Onboarding

Base URL: `/api/user`

All endpoints require authentication via `Authorization: Bearer <token>` header.

---

## Profile

### GET `/api/user/profile`

Get the authenticated user's profile.

**Response:**

```json
{
  "success": true,
  "data": {
    "name": "Martin",
    "email": "martin@example.com",
    "profile": {
      "displayName": "Martin B.",
      "avatar": null,
      "bio": "Engineering lead working on communication skills",
      "timezone": "America/New_York",
      "language": "en"
    }
  }
}
```

### PATCH `/api/user/profile`

Update profile fields. All fields are optional — only provided fields are updated.

**Request body:**

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | User's name (top-level field) |
| `displayName` | string | Display name |
| `bio` | string | Short bio (max 500 chars) |
| `avatar` | string | URL to avatar image |
| `timezone` | string | IANA timezone (e.g. `"America/New_York"`) |
| `language` | string | Language code (e.g. `"en"`) |

**Example request:**

```json
{
  "name": "Martin Babak",
  "displayName": "Martin B.",
  "bio": "Working on leadership communication",
  "timezone": "Europe/Prague"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "name": "Martin Babak",
    "email": "martin@example.com",
    "profile": {
      "displayName": "Martin B.",
      "avatar": null,
      "bio": "Working on leadership communication",
      "timezone": "Europe/Prague",
      "language": "en"
    }
  }
}
```

---

## Settings

### GET `/api/user/settings`

Get the authenticated user's app settings.

**Response:**

```json
{
  "success": true,
  "data": {
    "aiResponseStyle": "balanced",
    "suggestionsCount": 4,
    "practiceReminders": true,
    "weeklyDigest": true,
    "theme": "system",
    "analyticsEnabled": true
  }
}
```

### PATCH `/api/user/settings`

Update settings. All fields are optional.

**Request body:**

| Field | Type | Values | Default | Description |
|-------|------|--------|---------|-------------|
| `aiResponseStyle` | string | `"concise"`, `"detailed"`, `"balanced"` | `"balanced"` | How verbose AI suggestions are |
| `suggestionsCount` | number | 2–6 | 4 | Number of AI suggestions per turn |
| `practiceReminders` | boolean | | `true` | Daily practice reminders |
| `weeklyDigest` | boolean | | `true` | Weekly progress digest |
| `theme` | string | `"light"`, `"dark"`, `"system"` | `"system"` | UI theme preference |
| `analyticsEnabled` | boolean | | `true` | Allow usage analytics |

**Example request:**

```json
{
  "aiResponseStyle": "detailed",
  "suggestionsCount": 3,
  "practiceReminders": false
}
```

**Response:**

```json
{
  "success": true,
  "message": "Settings updated successfully",
  "data": {
    "aiResponseStyle": "detailed",
    "suggestionsCount": 3,
    "practiceReminders": false,
    "weeklyDigest": true,
    "theme": "system",
    "analyticsEnabled": true
  }
}
```

**How settings affect the app:**

- `suggestionsCount` — controls how many AI suggestions are generated per conversation turn
- `aiResponseStyle` — passed to AI prompts to adjust coaching verbosity

---

## Onboarding

Onboarding collects context about the user to personalize AI conversation coaching. The frontend should walk the user through steps, saving incrementally via PATCH, then call `/complete` at the end.

### GET `/api/user/onboarding`

Get onboarding status and all data.

**Response:**

```json
{
  "success": true,
  "data": {
    "profession": "Software Engineer",
    "role": "Team Lead",
    "industry": "Technology",
    "yearsExperience": 8,
    "primaryGoal": "Give better feedback to my team without seeming harsh",
    "communicationGoals": ["giving_feedback", "conflict_resolution", "assertiveness"],
    "challengingSituations": ["confronting_coworker", "giving_negative_feedback"],
    "challengeDescription": "I avoid conflict and often let issues fester",
    "comfortLevel": 2,
    "priorExperience": "some_reading",
    "completedAt": "2026-03-01T10:00:00.000Z",
    "skippedAt": null,
    "currentStep": 4,
    "isComplete": true
  }
}
```

### PATCH `/api/user/onboarding`

Update onboarding data incrementally. The frontend can save each step as the user completes it using `currentStep` to track progress.

**Request body — all fields optional:**

| Field | Type | Description |
|-------|------|-------------|
| `profession` | string | Job title (e.g. `"Software Engineer"`) |
| `role` | string | Role level (e.g. `"Team Lead"`, `"IC"`, `"Executive"`) |
| `industry` | string | Industry (e.g. `"Technology"`, `"Healthcare"`) |
| `yearsExperience` | number | Years of professional experience |
| `primaryGoal` | string | Main communication goal (free text) |
| `communicationGoals` | string[] | Selected goals (see predefined list below) |
| `challengingSituations` | string[] | Selected situations (see predefined list below) |
| `challengeDescription` | string | Free text elaboration on challenges |
| `comfortLevel` | number | 1–5 (1=very uncomfortable, 5=very confident) |
| `priorExperience` | string | `"none"`, `"some_reading"`, `"workshops"`, `"coaching"`, `"extensive"` |
| `currentStep` | number | Current onboarding step (0-based, for resume) |

**Predefined communication goals:**

```
giving_feedback, receiving_feedback, conflict_resolution,
negotiation, public_speaking, difficult_news,
building_rapport, assertiveness, active_listening
```

Custom strings are also accepted.

**Predefined challenging situations:**

```
confronting_coworker, asking_for_raise, saying_no,
giving_negative_feedback, handling_criticism,
speaking_up_in_meetings, networking, managing_up
```

Custom strings are also accepted.

**Example — Step 1 (who they are):**

```json
{
  "profession": "Software Engineer",
  "role": "Team Lead",
  "industry": "Technology",
  "yearsExperience": 8,
  "currentStep": 1
}
```

**Example — Step 2 (goals):**

```json
{
  "primaryGoal": "Give better feedback to my team",
  "communicationGoals": ["giving_feedback", "conflict_resolution"],
  "currentStep": 2
}
```

**Example — Step 3 (challenges):**

```json
{
  "challengingSituations": ["confronting_coworker", "giving_negative_feedback"],
  "challengeDescription": "I avoid conflict and let issues fester",
  "currentStep": 3
}
```

**Example — Step 4 (experience level):**

```json
{
  "comfortLevel": 2,
  "priorExperience": "some_reading",
  "currentStep": 4
}
```

**Response (for any step):**

```json
{
  "success": true,
  "message": "Onboarding data updated",
  "data": { /* full onboarding object */ }
}
```

### POST `/api/user/onboarding/complete`

Mark onboarding as complete. Call this after the user finishes all steps.

No request body needed.

**Response:**

```json
{
  "success": true,
  "message": "Onboarding completed",
  "data": {
    "isComplete": true,
    "completedAt": "2026-03-01T10:00:00.000Z",
    "skippedAt": null,
    ...
  }
}
```

### POST `/api/user/onboarding/skip`

Mark onboarding as skipped. The user can skip onboarding and fill it in later.

No request body needed.

**Response:**

```json
{
  "success": true,
  "message": "Onboarding skipped",
  "data": {
    "isComplete": true,
    "skippedAt": "2026-03-01T10:00:00.000Z",
    ...
  }
}
```

---

## Auth Response Changes

The `signup`, `login`, and `getMe` endpoints now include additional fields:

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "...",
      "email": "...",
      "name": "...",
      "profile": { ... },
      "settings": { ... },
      "onboardingComplete": false
    },
    "token": "..."
  }
}
```

Use `onboardingComplete` to decide whether to show the onboarding flow after login/signup.

---

## Onboarding Flow (Recommended Frontend Implementation)

1. After signup/login, check `onboardingComplete` in the auth response
2. If `false`, redirect to onboarding screen
3. Walk user through 4 steps, calling `PATCH /api/user/onboarding` after each step
4. After final step, call `POST /api/user/onboarding/complete`
5. Redirect to main app
6. User can skip at any time via `POST /api/user/onboarding/skip`
7. Allow re-editing onboarding data from profile/settings screen later

## How Onboarding Data Is Used

Once onboarding is complete, the user's background is automatically injected into AI prompts for:

- **Suggestions** — personalized to their profession, goals, and comfort level
- **Feedback** — calibrated to their prior experience and challenges
- **Analysis** — contextual coaching based on their development areas
- **Comparisons** — progress tracking relative to their stated goals

Skipped onboarding means AI coaching remains generic (no personalization).

---

## Error Responses

All endpoints return errors in this format:

```json
{
  "success": false,
  "message": "Description of what went wrong",
  "error": "Technical error details (development only)"
}
```

| Status | Meaning |
|--------|---------|
| 400 | Bad request (missing/invalid fields) |
| 401 | Not authenticated (missing or invalid token) |
| 404 | User not found |
| 500 | Server error |
