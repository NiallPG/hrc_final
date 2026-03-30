# Onboarding Flow Implementation Plan

## Overview

Dialogix is an AI-powered workplace communication coaching app. Users practice difficult professional conversations (asking for raises, conflict resolution, performance reviews, etc.) with AI-simulated counterparts, then receive coaching analysis based on leadership storytelling frameworks. The target users are working professionals at all experience levels.

**Current state:** The backend has a fully-built onboarding system (data model, step tracking, skip/complete endpoints), but the frontend has **zero onboarding screens**. After signup, users land directly on the dashboard with no personalization collected. This means the AI coaching runs without any user context — a significant experience gap.

**Goal:** Build a beautiful, animated 6-screen onboarding wizard that collects user data to power the existing personalization engine (`buildUserBackgroundString()` → all AI prompts).

---

## Architecture Decisions

### Navigation & Routing
- Add new page: `src/pages/onboarding.js` — a single file containing the full multi-step wizard
- Gate the onboarding via `AuthContext`: after signup, check `user.onboardingComplete`; if false, route to `/onboarding` instead of `/home`
- After completing or skipping onboarding, route to `/(tabs)/dashboard`
- The root index.js redirect logic must also check onboarding status

### Animation Strategy
- Use `react-native-reanimated` (already installed v4.1.1 but unused) for all animations
- Shared transitions between steps using `FadeIn`, `FadeOut`, `SlideInRight`, `SlideOutLeft`
- Micro-interactions on chip selection (scale bounce), slider movement, and progress indicator
- Use `Animated.Layout` for smooth layout transitions when content changes
- Entrance animations for each screen element (staggered fade-in from bottom)

### Data Flow
- Each screen saves progress via `PATCH /api/user/onboarding` with `currentStep` (backend already supports this)
- On final screen, call `POST /api/user/onboarding/complete`
- Skip button available on every screen → calls `POST /api/user/onboarding/skip`
- Frontend API service needs new onboarding methods added to `userAPI`

### Design Language
- Full-screen white backgrounds with subtle gradient accents
- Brand colors: primary red `#ee2624`, secondary yellow `#faed35`, dark `#303030`
- Large, bold headlines (28-32px) with secondary descriptive text (16px)
- Rounded selection chips and cards consistent with existing app patterns
- Progress indicator: animated dot/line stepper at top of each screen
- All existing design tokens from `config/theme.js` (COLORS, SPACING, FONTS, BORDER_RADIUS, SHADOWS)

---

## Screen-by-Screen Specification

### Screen 1: Welcome & Value Proposition
**Purpose:** Set the tone, build excitement, explain what Dialogix does.

**Layout:**
- Top: Dialogix logo (existing `Logo` component) with animated entrance (scale up + fade in)
- Center: Large headline "Practice Makes Perfect" with animated typing or fade-in effect
- Subtext: "Master difficult workplace conversations in a safe, AI-powered environment"
- 3 animated value prop cards that slide in staggered:
  1. 🎯 "Practice real scenarios" — Icon + short description
  2. 🤖 "AI-powered coaching" — Icon + short description
  3. 📈 "Track your growth" — Icon + short description
- Bottom: "Get Started" primary button (full width, red) + "Skip Setup" text link
- Decorative elements: Subtle yellow accent circles (matching existing login screen pattern)

**Data collected:** None — this is a welcome screen.

**Animations:**
- Logo scales from 0 → 1 with spring easing on mount
- Headline fades in 300ms after logo
- Value cards stagger in from bottom (200ms delay between each)
- Button slides up from below

---

### Screen 2: Professional Background
**Purpose:** Understand the user's work context for relevant coaching.

**Layout:**
- Progress bar: Step 2 of 5 (animated fill)
- Headline: "Tell us about yourself"
- Subtext: "This helps us tailor coaching to your professional context"
- **Profession** — Text input with placeholder "e.g., Software Engineer, Marketing Manager"
- **Industry** — Selectable chip grid (pre-defined options):
  - Technology, Healthcare, Finance, Education, Retail, Manufacturing, Media, Legal, Government, Non-profit, Other
- **Role Level** — Single-select horizontal chips:
  - Individual Contributor, Team Lead, Manager, Director, VP/Executive
- **Years of Experience** — Stylized segmented selector:
  - 0-2, 3-5, 6-10, 11-20, 20+
- Bottom: "Continue" button + "Skip" text link

**Data collected:** `profession`, `industry`, `role`, `yearsExperience`

**Animations:**
- Content slides in from right when entering this step
- Chips have a scale bounce (0.95 → 1.05 → 1.0) on selection with color fill transition
- Selected chips: red background with white text, unselected: light gray with dark text
- Continue button pulses subtly when all required fields are filled

---

### Screen 3: Communication Goals
**Purpose:** Identify what the user wants to improve — drives primary AI coaching focus.

**Layout:**
- Progress bar: Step 3 of 5
- Headline: "What do you want to improve?"
- Subtext: "Select your primary focus and any other goals"
- **Primary Goal** — Large single-select cards (one selection only):
  - "Improve confidence" — with confidence icon
  - "Better conflict resolution" — with handshake icon
  - "Stronger leadership presence" — with star icon
  - "Clearer communication" — with chat icon
  - "Build empathy" — with heart icon
  - "Networking skills" — with people icon
- **Other Goals** (multi-select chips, smaller):
  - Same options minus the selected primary goal
  - Label: "Any other areas? (optional)"
- Bottom: "Continue" + "Skip"

**Data collected:** `primaryGoal`, `communicationGoals[]`

**Animations:**
- Primary goal cards: larger card format with icon, lift up with shadow increase on selection
- When primary goal is selected, it gets a red border glow + checkmark animation
- Other goals chips: standard bounce on toggle
- Smooth layout transition when primary goal is selected (cards reflow)

---

### Screen 4: Challenging Situations
**Purpose:** Identify specific scenarios the user struggles with — used for RAG matching and coaching context.

**Layout:**
- Progress bar: Step 4 of 5
- Headline: "What situations challenge you?"
- Subtext: "We'll prioritize coaching for these scenarios"
- **Situation Chips** — Multi-select grid (2 columns):
  - Giving feedback
  - Receiving criticism
  - Public speaking
  - Difficult conversations
  - Negotiation
  - Team conflicts
  - Job interviews
  - Asking for a raise
- **Challenge Description** — Optional expandable text area:
  - Label: "Anything specific you'd like to work on?"
  - Placeholder: "e.g., I freeze up when my manager gives negative feedback..."
  - Appears with a smooth expand animation when user taps "Add details" link
- Bottom: "Continue" + "Skip"

**Data collected:** `challengingSituations[]`, `challengeDescription`

**Animations:**
- Chips stagger in from left/right alternating
- Selected chips: red background fill animation (left-to-right wipe)
- Text area expands from 0 height with spring animation
- Subtle haptic feedback on chip selection (if available)

---

### Screen 5: Experience & Comfort Level
**Purpose:** Calibrate the coaching difficulty and approach.

**Layout:**
- Progress bar: Step 5 of 5
- Headline: "How comfortable are you?"
- Subtext: "With difficult workplace conversations"
- **Comfort Level** — Custom interactive visual scale (1-5):
  - Animated slider or tap-to-select circles on a horizontal line
  - Each level has a label that appears on selection:
    1. "Very uncomfortable — I avoid them"
    2. "Somewhat uncomfortable — I get through them"
    3. "Neutral — Depends on the situation"
    4. "Comfortable — I handle most well"
    5. "Very comfortable — I seek them out"
  - Visual: circles grow/glow when selected, connecting line fills with red
- **Prior Experience** — Single-select vertical list with icons:
  - "No prior training" (blank slate icon)
  - "Self-taught (books, articles)" (book icon)
  - "Attended workshops" (presentation icon)
  - "Had professional coaching" (person icon)
  - "Extensive training" (graduation cap icon)
- Bottom: "Complete Setup" primary button + "Skip"

**Data collected:** `comfortLevel`, `priorExperience`

**Animations:**
- Comfort scale: circles animate fill from left to right as level increases
- Label text fades in/out with each selection change
- Prior experience options: subtle slide-in from bottom, staggered
- "Complete Setup" button has a celebratory micro-animation (slight scale pulse)

---

### Screen 6: Personalization Confirmation (Completion Screen)
**Purpose:** Confirm data was received, show a personalized welcome, create excitement.

**Layout:**
- Full-screen celebration moment
- Animated checkmark or confetti-style animation at top
- Headline: "You're all set, {name}!"
- Subtext: "We've personalized your experience"
- **Quick summary card** showing what was captured:
  - "{profession} in {industry}"
  - "Focus: {primaryGoal}"
  - "Comfort level: {comfortLevel label}"
  - Styled as a subtle card with the user's info
- **AI Personality Summary** — If generated quickly enough, show the 2-3 sentence summary the backend creates. Otherwise show "Generating your coaching profile..." with a loading animation
- **Suggested first scenario** — Based on their `challengingSituations`, suggest one of the 4 built-in templates:
  - "Based on your goals, try this first:" → scenario card
- Bottom: "Start Practicing" primary button (large, prominent)

**Data collected:** None — this is a confirmation/transition screen.

**Animations:**
- Checkmark draws itself (stroke animation) or confetti particles
- Summary card fades in with a slide-up
- AI summary text types itself out character by character (typewriter effect)
- Suggested scenario card slides up from bottom
- "Start Practicing" button enters with a bounce

---

## Implementation Checklist

### Phase 1: Foundation
- [x] Add onboarding API methods to `front_dia/src/services/api.js` (`userAPI.getOnboarding`, `updateOnboarding`, `completeOnboarding`, `skipOnboarding`)
- [x] Add `USER.ONBOARDING`, `USER.ONBOARDING_COMPLETE`, `USER.ONBOARDING_SKIP` to `front_dia/src/config/api.js` endpoint constants
- [x] Update `AuthContext.js` to store `onboardingComplete` from login/signup response
- [x] Update `pages/index.js` to route to `/onboarding` when authenticated but not onboarded
- [x] Update `pages/signup.js` to route to `/onboarding` after successful signup
- [x] Update `pages/login.js` to route to `/onboarding` for returning users with incomplete onboarding

### Phase 2: Onboarding Page Structure
- [x] Create `src/pages/onboarding.js` with step state management
- [x] Implement progress bar component with animated fill
- [x] Set up step navigation (forward, back, skip) with Reanimated transitions
- [x] Wire up step-by-step save to backend (`PATCH /api/user/onboarding` with `currentStep`)
- [x] Add "Skip" flow calling `POST /api/user/onboarding/skip`

### Phase 3: Individual Screens
- [x] Screen 1: Welcome — logo animation, value props, decorative elements
- [x] Screen 2: Professional Background — text input, chip grids, segment selector
- [x] Screen 3: Communication Goals — primary goal cards, secondary chips
- [x] Screen 4: Challenging Situations — multi-select chips, expandable text area
- [x] Screen 5: Comfort & Experience — interactive scale, prior experience list
- [x] Screen 6: Completion — checkmark animation, summary, AI personality summary fetch, suggested scenario

### Phase 4: Animations & Polish
- [x] Step transition animations (slide in/out with Reanimated)
- [x] Chip selection micro-interactions (scale bounce, color fill)
- [x] Comfort level scale animation (progressive fill)
- [x] Welcome screen staggered entrance animations
- [x] Completion screen celebration animation (checkmark draw or confetti)
- [x] Progress bar smooth fill animation between steps
- [x] Typewriter effect for AI personality summary on completion screen

### Phase 5: Edge Cases & Integration
- [x] Handle returning users who didn't finish onboarding (resume at `currentStep`)
- [x] Handle "Skip" from any screen gracefully
- [x] Ensure personality summary is triggered after onboarding completion
- [x] Test navigation flow: signup → onboarding → dashboard
- [x] Test navigation flow: login with incomplete onboarding → resume onboarding
- [x] Verify AI prompts properly personalize after onboarding completion
- [x] Back button behavior within onboarding (go to previous step, not exit)

---

## Files to Create/Modify

### New Files:
1. `front_dia/src/pages/onboarding.js` — The full onboarding wizard (single file, all 6 screens)

### Modified Files:
1. `front_dia/src/services/api.js` — Add `userAPI` onboarding methods
2. `front_dia/src/config/api.js` — Add USER endpoint constants
3. `front_dia/src/context/AuthContext.js` — Track `onboardingComplete`, route accordingly
4. `front_dia/src/pages/index.js` — Add onboarding gate to routing logic
5. `front_dia/src/pages/signup.js` — Route to onboarding after signup instead of home

---

## Design Tokens Reference (for implementation)

```javascript
// From config/theme.js — use these, don't hardcode values
COLORS.primary    = '#ee2624'  // CTA buttons, selected states, progress fill
COLORS.secondary  = '#faed35'  // Decorative accents, tip highlights
COLORS.dark       = '#303030'  // Headlines, primary text
COLORS.light      = '#d9d9d9'  // Unselected chip borders, dividers
COLORS.white      = '#ffffff'  // Backgrounds
COLORS.text.secondary = '#666666'  // Subtext, descriptions
COLORS.text.light     = '#999999'  // Placeholder text, skip links

SPACING.sm = 8    // Chip gaps
SPACING.md = 16   // Section padding
SPACING.lg = 24   // Between sections
SPACING.xl = 32   // Top/bottom page padding

BORDER_RADIUS.md  = 8   // Chips
BORDER_RADIUS.lg  = 12  // Cards
BORDER_RADIUS.xl  = 16  // Large cards
BORDER_RADIUS.full = 9999  // Circular elements

FONTS.sizes.md  = 16  // Body text
FONTS.sizes.lg  = 18  // Section headers
FONTS.sizes.xl  = 24  // Subheadlines
FONTS.sizes.xxl = 32  // Main headlines
```

## Backend Endpoints (already exist, ready to use)

```
GET    /api/user/onboarding           → Get current onboarding state
PATCH  /api/user/onboarding           → Update fields + currentStep
POST   /api/user/onboarding/complete  → Mark complete (sets isComplete, completedAt)
POST   /api/user/onboarding/skip      → Mark skipped (sets isComplete, skippedAt)
GET    /api/user/personality-summary   → Get/generate AI personality summary
POST   /api/user/personality-summary/refresh → Force regenerate summary
```

## Onboarding Data Model (already exists in backend)

```typescript
interface IOnboardingProfile {
  profession?: string;
  role?: string;
  industry?: string;
  yearsExperience?: number;
  primaryGoal?: string;
  communicationGoals: string[];
  challengingSituations: string[];
  challengeDescription?: string;
  comfortLevel: number;           // 1-5
  priorExperience?: 'none' | 'some_reading' | 'workshops' | 'coaching' | 'extensive';
  completedAt?: Date;
  skippedAt?: Date;
  currentStep: number;
  isComplete: boolean;
}
```
