# Sprint 7 Plan — Psychometric Evaluation + UI/UX + QA

## Goal

Transform Dialogix's psychometric evaluation from a free-form 2-3 sentence blob into a **structured, evidence-backed, evolving personality model** that actually drives AI coaching and is visible to users. Along the way, fix the most painful UI/UX and QA regressions surfaced by the deep scans.

## Scope

Two workstreams. The frontend workstream depends on the backend API contract below being honored. Both can proceed in parallel once the API contract is agreed.

---

## API CONTRACT (must be shipped by backend before frontend consumes)

### `GET /api/user/personality-profile`
Returns the structured psychometric profile. Always returns 200 with `profile: null` if not yet computed.

```json
{
  "success": true,
  "profile": {
    "dimensions": {
      "assertiveness":   { "score": 6, "label": "moderate",  "description": "You push back when it matters but sometimes hesitate." },
      "empathy":         { "score": 8, "label": "high",      "description": "You acknowledge others' feelings consistently." },
      "directness":      { "score": 5, "label": "moderate",  "description": "You sometimes soften your message." },
      "conflictStyle":   { "value": "accommodating", "description": "You lean toward yielding to keep the peace." }
    },
    "strengths":   ["High empathy", "Good emotional awareness"],
    "growthAreas": ["Directness when stakes are high", "Assertiveness in disagreement"],
    "confidence":  0.62,
    "evidenceCount": 34,
    "summary": "Short 2-3 sentence narrative for back-compat and copy paste.",
    "generatedAt": "2026-04-19T12:00:00.000Z"
  }
}
```

### `POST /api/user/personality-profile/refresh`
Force a recompute. Same response shape as GET.

### Back-compat
Keep `GET /api/user/personality-summary` returning the existing string shape — frontend will migrate over time.

---

## BACKEND WORKSTREAM

### B1. Structured psychometric profile (CORE — psychometric eval)
- **Add to `backend/src/models/User.ts`:** `personalityProfile` subdocument matching the API contract above. Add `personalityProfileGeneratedAt` and `personalityEvidenceCount`.
- **New file `backend/src/services/psychometricService.ts`:**
  - `computePersonalityProfile(userId)` — pulls onboarding + last N completed conversations (messages + analysis), calls a single structured LLM prompt that returns JSON matching the dimensions above, validates it, persists it to User.
  - Dimension extraction prompt is a single strong system prompt with: onboarding context, transcript excerpts (truncated), strict JSON schema, examples of low/med/high for each dimension.
  - Fail closed: if LLM output can't be parsed as the expected schema, don't overwrite existing profile.
- **Controller additions in `backend/src/controllers/userController.ts`:**
  - `getPersonalityProfile` — returns the stored profile; if stale (> 7 days) or `evidenceCount` increased by > 3 since last compute, kicks off recompute async and returns stored copy.
  - `refreshPersonalityProfile` — forces sync recompute.
- **Routes in `backend/src/routes/userRoutes.ts`:** wire the two endpoints above with existing auth middleware.
- **Call recompute on these triggers:**
  - Completing onboarding (`userController.completeOnboarding`) — clear timestamps so next read computes fresh.
  - After conversation analysis succeeds (`conversationController.analyzeConversation`) — fire-and-forget, log errors.

### B2. Inject profile into all AI prompts (CORE — makes coaching actually use the model)
- **`backend/src/services/prompts.ts`:** Modify `buildUserBackgroundString()` to append a `--- YOUR COMMUNICATION PROFILE ---` section when a profile exists, listing each dimension with score, label, and description, plus growth areas and session focus.
- Update `getUserSuggestionsPrompt`, `getFeedbackPrompt`, `getConversationAnalysisPrompt` so the system prompt references "the user's current growth area" explicitly.
- Only inject when profile is non-null — do not pad prompts with empty sections.
- Pass the profile through from controller → service → prompt builder.

### B3. Critical security & stability fixes
- **`authController.ts:9` and `middleware/auth.ts:48`:** remove `JWT_SECRET` default fallback. Throw at boot if `process.env.JWT_SECRET` is not set.
- **`authController.ts:218`:** remove the `resetToken` field from the forgot-password response entirely (including the dev-mode branch). Log it to server logs instead.
- **`conversationController.ts:186`:** reject messages longer than 5000 chars with a 400.
- **`conversationController.ts:46`:** validate that `context.reason` or `context.goal` is a non-empty string.
- **`conversationController.ts:394,433`:** validate `req.params.id` with `mongoose.Types.ObjectId.isValid` before querying.

### B4. Rate limiting
- Add `express-rate-limit` middleware. Apply 30 req/min to `/api/conversations/*/respond` and `/api/conversations/*/analyze` and the new personality-profile refresh endpoint. Per-user (by userId from auth) keyed.

### B5. Error response standardization
- Normalize all controller error responses to `{ success: false, message, error?: string }`. Audit `authController`, `userController`, `conversationController`, `notificationController`. Do not touch success shapes.

### B6. JSON parse safety in aiService
- Wrap every `JSON.parse(response)` in `aiService.ts` (lines ~153, 193, 226, 324, 374) in try/catch. On parse failure return a structured 422-friendly error to the controller rather than throwing.

### B7. Tests (minimum viable)
- Unit test `psychometricService.computePersonalityProfile` with a stubbed AI response.
- Integration test for `GET /api/user/personality-profile` (authed + unauthed + stale cache).
- Unit test the new validators (message length, ObjectId, context).

---

## FRONTEND WORKSTREAM

### F1. Structured personality dimensions UI (CORE — psychometric eval)
- **`front_dia/src/services/api.js`:** add `userAPI.getPersonalityProfile()` and `userAPI.refreshPersonalityProfile()` hitting the new endpoints.
- **`front_dia/src/config/api.js`:** add endpoint constants.
- **New component `front_dia/src/components/PersonalityProfileCard.js`:**
  - Renders each dimension as a labelled bar (0-10) with dimension name, score, colored fill gradient, short description.
  - Shows `strengths` and `growthAreas` as pill lists.
  - Shows confidence as a small footer ("Confidence 62% — based on 34 messages").
  - Graceful empty state: "Complete a few practice conversations to unlock your communication profile" + CTA.
  - Graceful error state with retry.
  - Loading state uses skeletons, not a blank spinner.
- **`front_dia/src/pages/(tabs)/profile.js`:** replace the current `personality-summary` card (lines ~155-183) with `PersonalityProfileCard`. Keep the summary string below the bars for narrative context. Add a "Refresh" button wired to `refreshPersonalityProfile`.
- **`front_dia/src/pages/onboarding.js` CompletionScreen:** after onboarding completes, show the card in a simplified "preview" mode with copy "Your profile will sharpen as you practice."

### F2. Fix typewriter memory leak (HIGH bug)
- **`front_dia/src/pages/onboarding.js:~784-791`:** add cleanup to the typewriter `setInterval` useEffect: return `() => clearInterval(interval)`.

### F3. Comfort-scale visual redesign
- **`front_dia/src/pages/onboarding.js` ComfortScreen (~610-664):** replace the bare 1-5 dots with a horizontal gradient-anchored scale:
  - 5 pill targets in a row, each min 48×48 tap area.
  - Color gradient from soft red (1) → neutral (3) → green (5).
  - Always-visible numeric label under each pill AND a full descriptive sentence ("Very uncomfortable — I avoid them") under the selected pill.
  - `accessibilityRole="radio"`, `accessibilityState={{ selected }}`, `accessibilityLabel` per level.

### F4. Accessibility pass (targeted, not everything)
Focus on the highest-impact surfaces:
- **Chip component in onboarding.js (~168-192):** add `accessibilityRole="button"` and `accessibilityState={{ selected }}` and descriptive `accessibilityLabel`.
- **Comfort scale pills:** see F3.
- **FeedbackModal close button:** add `accessibilityRole="button"` and `accessibilityLabel="Close"`.
- **`front_dia/src/config/theme.js`:** bump `COLORS.text.light` from `#999999` to `#666666` (WCAG AA contrast on white).
- Add `accessibilityRole="button"` + label to primary/skip buttons on every onboarding screen.

### F5. Dashboard personality card
- **`front_dia/src/pages/(tabs)/dashboard.js` (~147-167):** below the stats section, add a compact version of `PersonalityProfileCard` showing top 2 dimensions + top growth area + "See full profile →" link to profile.

### F6. Validation + empty/error states
- **Onboarding SituationsScreen:** disable "Continue" until at least 1 situation is selected.
- **Reflect page (`front_dia/src/pages/(tabs)/reflect.js:40-72`):** add empty state "Complete a conversation to start reflecting" instead of indefinite spinner.
- **Profile personality card:** already covered in F1 — include retry affordance.

### F7. Code quality
- Move hardcoded colors in onboarding.js, profile.js, dashboard.js, reflect.js to theme tokens (`COLORS.background`, `COLORS.card`, `COLORS.border`). Create these tokens if missing.
- Remove `console.log` residue.

---

## OUT OF SCOPE FOR SPRINT 7 (documented, not done)

- Full dark mode.
- Full retake-assessment flow (F3 in the audit) — deferred, requires design review.
- Full TypeScript `any` cleanup — only fix blocking cases.
- Structured logger (pino/winston) — keep console.error for now.
- Playwright E2E for onboarding — deferred.

---

## Execution order

1. Backend B1–B2 (profile schema + service + prompt injection) — largest leverage.
2. Backend B3–B6 in parallel with B1–B2 once the schema change is merged.
3. Frontend F1 once the API contract is live.
4. Frontend F2–F7 in parallel with F1 (F2 is independent, do it first as a quick win).
5. Backend B7 tests alongside.

## Success check

After execution, the following must be true:
- `GET /api/user/personality-profile` returns the structured shape for an authed user with completed onboarding.
- AI suggestion prompts visibly reference the user's dimensions (verifiable by logging the final prompt in dev).
- The onboarding typewriter no longer leaves a running interval after unmount (verifiable by navigating away during the animation).
- The comfort scale has always-visible labels and 48px+ targets with correct a11y roles.
- Profile screen renders the new `PersonalityProfileCard`.
- Dashboard shows a compact personality card.
- No regression in existing tests (`npm test` in both backend and front_dia).
