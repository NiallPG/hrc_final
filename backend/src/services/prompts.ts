import { IContext, IMessage } from "../models/Conversation";
import {
  IOnboardingProfile,
  IPersonalityProfile,
  IUserSettings,
} from "../models/User";
import type { CoachingContext } from "./vectorService";

/**
 * DIALOGIX CONVERSATION STRATEGY
 * ===============================
 * This app implements COMPREHENSIVE LEADERSHIP STORYTELLING FRAMEWORKS
 * for coaching-grade communication development.
 *
 * THREE INTERCONNECTED MODELS:
 *
 * 1. PEAK (+) STORYTELLING™ - Structural Framework (the 'WHAT')
 *    - Three temporal layers: Past (P), Current (C), Future (F)
 *    - Dual archetypal cycles: Intention (Virtuous/Collaborative/Self-Serve)
 *      and Audience (Lover/Care-Giver/Ruler-Hero)
 *    - Sense-making process: Intentional Selection → Reflective Connection → Archetype Alignment
 *
 * 2. STORYTELLING FLOW PROCESS - Execution Dynamics (the 'HOW')
 *    - Consciousness of storytelling moment → Unclear start (raking through) →
 *      Rough unfolding → Feedback loops → Adaptive adjustment
 *    - Non-linear, cyclical process with real-time editing via audience feedback
 *
 * 3. BEHAVIOR-OVER-TIME GRAPH - Developmental Trajectory (the 'WHEN')
 *    - 5 stages: Intention → Openness & Receptivity → Discriminating & Synthesizing →
 *      Dialogical Exchanges → Heightened Cultural Consciousness
 *    - Expanding cone: Growing influence, sophistication, and behavioral range
 *
 * IMPLEMENTATION:
 * - User Suggestions: Apply Peak framework with archetypes and P-C-F integration
 * - Feedback: Analyze through Flow Process (clarity vs raking) + Peak structure
 * - Full Analysis: Comprehensive assessment through all three frameworks
 *
 * EXCEPTION: Role-play responses from simulated person should be REALISTIC, VARIED,
 * context-based responses representing common real-world human behavior - NOT framework-based.
 *
 * This creates a powerful learning environment: framework-guided coaching + realistic practice.
 */

/**
 * Format RAG context (LMS strategies + past conversations) for injection into prompts.
 * Returns empty string if context is empty.
 */
export function buildRAGContextBlock(ragContext: CoachingContext | null | undefined): string {
  if (!ragContext) return "";
  const { strategies, pastConversations } = ragContext;
  if (strategies.length === 0 && pastConversations.length === 0) return "";

  const parts: string[] = [];

  if (strategies.length > 0) {
    parts.push(
      "--- RELEVANT COMMUNICATION STRATEGIES (from our expert library - reference these when coaching) ---",
      ...strategies.map(
        (s) =>
          `### ${s.title} (relevance: ${s.score.toFixed(2)})\n${s.content || "(no content)"}`
      )
    );
  }

  if (pastConversations.length > 0) {
    parts.push(
      "--- USER'S RELEVANT PAST CONVERSATIONS ---",
      pastConversations
        .map(
          (c) =>
            `- "${c.title || "Untitled"}" (similarity: ${c.score.toFixed(2)})`
        )
        .join("\n")
    );
  }

  return `\n\n${parts.join("\n\n")}\n\nCRITICAL: You MUST use the strategies above. In your feedback and improved suggestions, cite at least one strategy by name (e.g. "using the SBI model," "the DESC method," "BATNA"). Do not give generic advice when these strategies have been provided—apply their specific steps or phrasing.`;
}

/**
 * Build context string from conversation context
 */
export function buildContextString(context: IContext): string {
  const parts = [];

  if (context.place) parts.push(`Place: ${context.place}`);
  if (context.person) parts.push(`Person: ${context.person}`);
  if (context.personRole) parts.push(`Their role: ${context.personRole}`);
  if (context.reason) parts.push(`Reason for conversation: ${context.reason}`);
  if (context.goal) parts.push(`Your goal: ${context.goal}`);
  if (context.additionalInfo)
    parts.push(`Additional info: ${context.additionalInfo}`);

  return parts.join("\n");
}

/**
 * Build conversation history string
 */
export function buildHistoryString(messages: IMessage[]): string {
  if (!messages || messages.length === 0) return "";

  return messages
    .map((msg) => {
      const speaker = msg.role === "user" ? "You" : "Them";
      return `${speaker}: ${msg.content}`;
    })
    .join("\n");
}

/**
 * Build a user background string from onboarding data.
 * Injected into AI prompts to personalize coaching.
 * Returns empty string if onboarding was skipped or not completed.
 */
export function buildUserBackgroundString(
  onboarding?: IOnboardingProfile,
  settings?: IUserSettings,
  personalityProfile?: IPersonalityProfile | null
): string {
  const hasOnboarding = !!onboarding && onboarding.isComplete && !onboarding.skippedAt;

  if (!hasOnboarding && !personalityProfile) {
    return "";
  }

  const parts: string[] = [];

  if (hasOnboarding && onboarding) {
    // Professional identity
    const identityParts: string[] = [];
    if (onboarding.profession) identityParts.push(onboarding.profession);
    if (onboarding.role) identityParts.push(`(${onboarding.role})`);
    if (onboarding.industry) identityParts.push(`in ${onboarding.industry}`);
    if (onboarding.yearsExperience)
      identityParts.push(`with ${onboarding.yearsExperience} years of experience`);
    if (identityParts.length > 0) {
      parts.push(`User's professional background: ${identityParts.join(" ")}`);
    }

    // Communication goals
    if (onboarding.primaryGoal) {
      parts.push(`Their main communication goal: ${onboarding.primaryGoal}`);
    }
    if (onboarding.communicationGoals?.length > 0) {
      parts.push(
        `Areas they want to improve: ${onboarding.communicationGoals
          .map((g) => g.replace(/_/g, " "))
          .join(", ")}`
      );
    }

    // Challenges
    if (onboarding.challengingSituations?.length > 0) {
      parts.push(
        `Situations they find challenging: ${onboarding.challengingSituations
          .map((s) => s.replace(/_/g, " "))
          .join(", ")}`
      );
    }
    if (onboarding.challengeDescription) {
      parts.push(`Their self-described challenge: "${onboarding.challengeDescription}"`);
    }

    // Comfort level
    if (onboarding.comfortLevel) {
      const comfortLabels: Record<number, string> = {
        1: "very uncomfortable with difficult conversations",
        2: "somewhat uncomfortable with difficult conversations",
        3: "moderately comfortable with difficult conversations",
        4: "fairly comfortable with difficult conversations",
        5: "very confident with difficult conversations",
      };
      parts.push(`Comfort level: ${comfortLabels[onboarding.comfortLevel] || "unknown"}`);
    }

    // Experience
    if (onboarding.priorExperience) {
      const expLabels: Record<string, string> = {
        none: "no prior communication training",
        some_reading: "has done some self-directed reading on communication",
        workshops: "has attended communication workshops",
        coaching: "has had professional communication coaching",
        extensive: "has extensive communication training background",
      };
      parts.push(
        `Prior training: ${expLabels[onboarding.priorExperience] || onboarding.priorExperience}`
      );
    }
  }

  // AI response style preference
  if (settings?.aiResponseStyle && settings.aiResponseStyle !== "balanced") {
    parts.push(`User prefers ${settings.aiResponseStyle} AI responses`);
  }

  const backgroundSection =
    parts.length > 0
      ? `\n\n--- USER BACKGROUND (personalize your coaching to this person) ---\n${parts.join("\n")}`
      : "";

  const profileSection = buildPersonalityProfileBlock(personalityProfile);

  if (!backgroundSection && !profileSection) return "";

  return `${backgroundSection}${profileSection}`;
}

/**
 * Format the structured personality profile as a prompt section.
 * Returns empty string if profile is null or undefined.
 */
export function buildPersonalityProfileBlock(
  profile?: IPersonalityProfile | null
): string {
  if (!profile) return "";

  const { dimensions, strengths, growthAreas, confidence, summary } = profile;

  const lines: string[] = [
    `- Assertiveness: ${dimensions.assertiveness.score}/10 (${dimensions.assertiveness.label}) — ${dimensions.assertiveness.description}`,
    `- Empathy: ${dimensions.empathy.score}/10 (${dimensions.empathy.label}) — ${dimensions.empathy.description}`,
    `- Directness: ${dimensions.directness.score}/10 (${dimensions.directness.label}) — ${dimensions.directness.description}`,
    `- Conflict style: ${dimensions.conflictStyle.value} — ${dimensions.conflictStyle.description}`,
  ];

  if (strengths.length > 0) {
    lines.push(`- Strengths: ${strengths.join("; ")}`);
  }
  if (growthAreas.length > 0) {
    lines.push(`- Growth areas (THIS SESSION'S FOCUS): ${growthAreas.join("; ")}`);
  }
  lines.push(`- Profile confidence: ${(confidence * 100).toFixed(0)}%`);
  if (summary) {
    lines.push(`- Narrative: ${summary}`);
  }

  return `\n\n--- YOUR COMMUNICATION PROFILE (use this to target coaching at the user's current growth areas) ---\n${lines.join("\n")}`;
}

/**
 * Generate prompt for user suggestions using Leadership Storytelling Framework
 */
export function getUserSuggestionsPrompt(
  context: IContext,
  conversationHistory: IMessage[],
  count: number = 5,
  ragContext?: CoachingContext | null
): string {
  const contextString = buildContextString(context);
  const ragBlock = buildRAGContextBlock(ragContext);
  const historyString = buildHistoryString(conversationHistory);

  // Extract the last message from the other person (role-player) if conversation has started
  const lastOtherPersonMessage =
    conversationHistory.length > 0
      ? conversationHistory
          .slice()
          .reverse()
          .find((msg) => msg.role === "other")?.content || null
      : null;

  return `You are a leadership communication coach helping someone practice storytelling-based conversation using the Peak Storytelling Framework. When the user's communication profile is provided below, tailor each suggestion toward the user's current growth area so they can practice that specific dimension in this response.

Context:
${contextString}
${ragContext?.strategies?.length ? "\nWhen suggesting what to say next, you MAY weave in phrasing or structure from the RELEVANT COMMUNICATION STRATEGIES below (e.g. SBI, DESC, BATNA) so the user can practice those frameworks in the conversation. Keep suggestions natural and conversational, but grounded in those strategies when they fit." : ""}

${
  historyString
    ? `Conversation so far:\n${historyString}\n\n🎯 CRITICAL - RESPOND TO WHAT THEY JUST SAID:\nThe other person just said: "${lastOtherPersonMessage}"\n\nYour suggestions MUST be DIRECT RESPONSES to this specific message. Don't ignore what they said. Each suggestion should acknowledge and respond to THEIR words, tone, and implied needs.\n\nConsider what their message reveals:\n- What are they feeling? (interested, skeptical, busy, defensive, curious, etc.)\n- What did they ask or imply?\n- What opening did they give you?\n- What resistance or concern did they express?\n- How engaged are they?\n\nYour suggestions must REACT to these signals, not just continue with a pre-planned script.\n`
    : `This is the START of the conversation.\n\nCRITICAL: Generate REALISTIC OPENING LINES that someone would actually use to BEGIN this conversation in real life. Consider:
- How people naturally greet each other in this context (${
        context.place || "this setting"
      })
- The relationship dynamic (speaking to ${context.person || "someone"} ${
        context.personRole ? `who is ${context.personRole}` : ""
      })
- A natural way to introduce the topic: ${context.reason || "the subject"}
- Appropriate formality level for the situation

These must be ACTUAL conversation starters people say, not abstract statements. Examples of good openers:
- "Hey [name], do you have a minute? I wanted to talk about..."
- "Thanks for meeting with me. I was hoping we could discuss..."
- "I know you're busy, but could we talk about..."
- "[Greeting], I've been thinking about... and wanted to get your input."

`
}

Using the PEAK STORYTELLING FRAMEWORK, generate ${count} different ${
    historyString ? "response" : "OPENING"
  } options. This framework emphasizes identity-based leadership storytelling.

THE THREE TEMPORAL LAYERS (Must be integrated):
- PAST (P - Selected Lived Moment): Draw from Internal Formative Experiences (IFE) or Life Formative Experiences (LFE) that are RELEVANT to this situation. Don't just reference the past—select specific experiential moments that carry meaning and wisdom applicable here.
- CURRENT (C - Role Characteristics): Acknowledge their current position, capabilities, and reality in this relationship and context. What role are they playing right now? (Employee seeking support, friend offering help, professional making a request, etc.)
- FUTURE (F - Future Possibilities): Point toward aspirational outcomes, desired future states, and vision. What positive future are they working toward through this conversation?

LEADERSHIP ARCHETYPES - INTENTIONAL SELECTION:
The narrator's intentionality drives which archetype to embody. Choose archetypes that align with their goal: ${
    context.goal || "having a productive conversation"
  }

Consider AUDIENCE EXPECTATIONS (what the other person needs):
- Does the other person need a LOVER (passion, connection, emotional resonance)?
- Do they need a CARE-GIVER (nurturing, support, protection)?
- Do they expect a RULER/HERO (authority, achievement, transformation)?

Generate suggestions using these ARCHETYPE combinations (pick ${count} different ones):

VIRTUOUS LEADER ARCHETYPES (Ethical excellence, moral authority):
- Caregiver: Nurturing, supportive, protecting others' interests. Use when the other person needs support or reassurance.
- Sage: Wisdom-sharing, guiding through insight and experience. Use when knowledge or perspective is needed.
- Innocent: Authentic, transparent, building trust through honesty. Use when establishing credibility or showing vulnerability.

COLLABORATIVE LEADER ARCHETYPES (Consensus-building, teamwork):
- Everyperson: Relatable, common ground, "we're in this together". Use to create equality and shared experience.
- Lover: Building connection, passion, emotional resonance. Use when relationship depth or enthusiasm matters.
- Jester: Lightness, perspective, easing tension through appropriate levity. Use to diffuse tension or shift mood.

SELF-SERVE/ACHIEVEMENT ARCHETYPES (Personal goals, individual focus):
- Hero: Overcoming challenges, driving transformation, taking action. Use when courage or change is needed.
- Ruler: Authority, decision-making, taking charge. Use when direction or decisive leadership is required.
- Explorer: Innovation, discovery, pushing boundaries. Use when new approaches or risk-taking is valuable.

🚨 VARIETY MANDATE - NO REPETITION:
Each of the ${count} suggestions must be FUNDAMENTALLY DIFFERENT in:
1. STRATEGIC APPROACH: Different goals/directions (ask question vs make statement vs share story vs propose action vs acknowledge feeling)
2. CONTENT: Different specific points, examples, or information to address
3. CONVERSATIONAL MOVE: Different ways to advance/shift/deepen the conversation
4. ARCHETYPE: Different leadership stance (don't just vary tone of same content)

❌ BAD (all basically the same):
- "I'd like to discuss the deadline" (professional)
- "Can we talk about the deadline?" (friendly)  
- "Let's address the deadline" (direct)

✅ GOOD (genuinely different strategies):
- "I noticed the deadline shifted—what's driving that change?" (Sage: seeking to understand)
- "I'm juggling three projects now. Can we prioritize what's most critical?" (Everyperson: shared challenge)
- "I've handled similar crunches before. Want to brainstorm solutions together?" (Hero: offering partnership)
- "How are you feeling about the timeline? I want to make sure we're aligned." (Caregiver: emotional check-in)
- "Let me propose a revised schedule that could work for both of us." (Ruler: taking initiative)

THE SENSE-MAKING NARRATIVE PROCESS (Follow these steps):

Step 1 - INTENTIONAL SELECTION: 
The narrator's intentionality drives selection of relevant lived moments appropriate for THIS specific situation. Ask: What past experience is most relevant here? Don't randomly mention the past—purposefully select what matters.

Step 2 - REFLECTIVE CONNECTION:
Thoughtful reflection on role identity and characteristics prompts meaningful connections between past experiences and current role. Ask: How does this experience inform who I am in this conversation RIGHT NOW?

Step 3 - ARCHETYPE ALIGNMENT:
When the story performance aligns with the expected archetype, effective storytelling is achieved. The audience's needs call for particular archetypes—success depends on MATCHING these expectations.

Each suggestion must demonstrate:
1. INTENTIONAL SELECTION: Purposefully chosen approach with relevant lived moment (not random past references)
2. REFLECTIVE CONNECTION: Clear link showing how past experience informs current role and capability
3. TEMPORAL INTEGRATION: Natural weaving of P→C→F (past grounds present, present points to future)
4. ARCHETYPE ALIGNMENT: Match archetype to what the audience (other person) needs in this moment
${
  !historyString
    ? `
5. REALISTIC & PRACTICAL: Must be something a real person would actually SAY to start this conversation
6. CONTEXT-APPROPRIATE: Match the formality, relationship, and setting  
7. ACTIONABLE: The other person should clearly understand why you're starting this conversation`
    : ""
}

🎭 REALISM & CONTEXT-AWARENESS:
${
  historyString
    ? `
Based on WHERE THE CONVERSATION IS NOW:
- If they seemed positive/engaged → Suggestions can be bolder, ask for more, deepen connection
- If they seemed skeptical/resistant → Include options to address concerns, build trust, find common ground
- If they seemed busy/distracted → Include brief, respectful options that acknowledge their time
- If they seemed curious → Include options that share more info, invite dialogue, explore together
- If they seemed defensive → Include options that validate, empathize, or reframe non-threateningly
- If they seemed confused → Include options that clarify, simplify, or check understanding

Read the EMOTIONAL STATE and ENGAGEMENT LEVEL from their last message and adapt accordingly!
`
    : ""
}

Each suggestion must be:
✓ Something a REAL person would actually say in this moment
✓ Appropriate for this SPECIFIC point in THIS conversation (not generic)
✓ Responsive to what just happened (not ignoring context)
✓ Natural language people actually use (not corporate-speak unless context demands it)
✓ Actionable and clear about what happens next

QUALITY INDICATORS:
- Greater storytelling: Past, present, future flow naturally; archetype matches audience need perfectly; intentionality is clear; DIRECTLY responds to conversation state
- Good storytelling: Temporal layers present but might feel forced; archetype is appropriate but not optimized; somewhat responsive
- Poor storytelling: Missing layers; archetype misaligned with audience; no clear intentionality; IGNORES what the other person just said
${ragBlock}

COACHING TRANSPARENCY — "WHY THIS WORKS":
Each suggestion must include a "framework" label and a short "rationale" so the user
can SEE why each option is being recommended. This is what makes the practice
educational rather than just suggestion-tapping.

- "framework": Name the SPECIFIC technique this suggestion uses. ${
    ragContext?.strategies?.length
      ? `Prefer the named strategies from the RELEVANT COMMUNICATION STRATEGIES section above (e.g. "SBI", "DESC", "BATNA", "Nonviolent Communication") whenever one fits. If none fits, use the leadership archetype name (e.g. "Caregiver archetype") or a known communication concept (e.g. "Active listening", "I-statement", "Open-ended question").`
      : `Use the leadership archetype name (e.g. "Caregiver archetype", "Hero archetype") or a known communication concept (e.g. "Active listening", "I-statement", "Open-ended question", "Reframing"). Do NOT invent framework names.`
  }
- "rationale": ONE sentence (max 25 words) explaining WHY this approach fits THIS moment. Reference what the other person just said or the user's goal. Do not be generic — name the specific signal this responds to.

Return ONLY a JSON object with this format:
{
  "suggestions": [
    {
      "text": "the actual message text that RESPONDS to their last message",
      "archetype": "Caregiver/Hero/Sage/etc",
      "description": "Brief 3-5 word description of the strategic approach",
      "framework": "SBI / DESC / BATNA / Caregiver archetype / Open-ended question / etc.",
      "rationale": "One sentence explaining WHY this approach fits this specific moment.",
      "storytellingLayer": "How this responds to what they said + integrates P-C-F"
    }
  ]
}

FINAL CHECKLIST before generating:
${
  historyString
    ? `
✓ Did I read what they just said carefully?
✓ Does each suggestion RESPOND to their specific words/tone/needs?
✓ Are all ${count} suggestions FUNDAMENTALLY DIFFERENT (not just rephrased)?
✓ Do they reflect different strategic choices a real person would consider?
✓ Are they realistic for this exact moment in this conversation?
`
    : `
✓ Are these realistic ways people START this type of conversation?
✓ Are all ${count} suggestions FUNDAMENTALLY DIFFERENT opening strategies?
✓ Do they fit the context, relationship, and setting?
`
}`;
}

/**
 * Generate prompt for feedback on custom message using Storytelling Framework
 */
export function getFeedbackPrompt(
  context: IContext,
  conversationHistory: IMessage[],
  customMessage: string,
  ragContext?: CoachingContext | null
): string {
  const contextString = buildContextString(context);
  const historyString = buildHistoryString(conversationHistory);
  const ragBlock = buildRAGContextBlock(ragContext);

  return `You are a leadership storytelling coach helping someone develop their narrative communication using the Peak Storytelling Framework. When the user's communication profile is provided below, anchor your feedback on the user's current growth area and call it out explicitly.

Context:
${contextString}

${historyString ? `Conversation so far:\n${historyString}\n` : ""}

They want to say: "${customMessage}"
${ragContext?.strategies?.length ? "\n\nIMPORTANT: Relevant communication strategies from our library are provided below. Your feedback and improved suggestions MUST reference and apply them by name (e.g. SBI model, DESC method, BATNA, de-escalation techniques). Give concrete, strategy-based advice, not generic tips." : ""}

Analyze their message through the STORYTELLING FLOW PROCESS and PEAK FRAMEWORK:

FRAMEWORK 2: STORYTELLING FLOW PROCESS ANALYSIS

The journey of storytelling includes these critical stages:

1. CONSCIOUSNESS OF STORYTELLING MOMENT: Did they recognize this as an opportunity to tell their story meaningfully? Or did they just say words without awareness?

2. UNCLEAR START → "RAKING THROUGH EXPERIENCES": A critical juncture. Did they start clearly with intentional selection, OR did they mentally "rake through" experiences without focus, leading to scattered narrative? The "raking through" process significantly impacts quality—being unclear initially leads to unfocused messages.

3. INTENTIONAL SELECTION vs SCATTERED APPROACH: Did they purposefully select relevant lived moments (IFE/LFE) appropriate for this situation? Or throw in random references?

4. REFLECTIVE CONNECTION: Does their message show thoughtful reflection connecting past experience to current role identity? Is there a clear "why this matters now"?

FRAMEWORK 1: PEAK STORYTELLING STRUCTURE ANALYSIS

5. TEMPORAL INTEGRATION (P-C-F Layers): 
   - PAST: Do they reference a relevant lived moment/experience?
   - CURRENT: Do they acknowledge their current role and reality in this relationship?
   - FUTURE: Do they point toward goals, aspirations, or desired outcomes?
   - Integration quality: Do these flow naturally or feel forced?

6. ARCHETYPE ALIGNMENT:
   - INTENTION CYCLE: Which leadership archetype are they embodying (Virtuous/Collaborative/Self-Serve)?
   - AUDIENCE CYCLE: Does this match what the other person needs (Lover/Care-Giver/Ruler-Hero expectations)?
   - Alignment: Is there a match between their intention and audience expectations?

7. AUDIENCE AWARENESS: Do they understand and respond to the other person's likely needs/expectations? Or are they self-focused?

8. QUALITY LEVEL: Rate their attempt on the spectrum from "Good" to "Greater" storytelling effectiveness.

Provide:
1. Direct feedback (3-4 sentences) addressing them with "you/your" - analyze their storytelling effectiveness through BOTH Flow Process (clarity, raking through) and Peak Framework (temporal integration, archetype alignment)
2. 3 improved variations that enhance their storytelling capability, each using a different leadership archetype better aligned with the audience's needs
${ragBlock}

Return ONLY a JSON object with this format:
{
  "feedback": "your direct feedback using storytelling framework principles and 'you/your'",
  "improvedSuggestions": [
    {
      "text": "improved message text",
      "archetype": "Caregiver/Hero/Sage/etc",
      "description": "Brief 3-5 word description",
      "storytellingImprovement": "One sentence explaining how this version better integrates the framework"
    }
  ]
}`;
}

/**
 * Generate prompt for other person's response - REALISTIC VERSION
 *
 * NOTE: This is the ONLY prompt that does NOT follow the storytelling framework.
 * Role-play responses should be completely realistic, context-based, and represent
 * the most common real-world reactions - not idealized storytelling communication.
 *
 * This creates authentic human responses that may be:
 * - Short, curt, or dismissive
 * - Annoyed, frustrated, or rude when contextually appropriate
 * - Distracted or disinterested
 * - Defensive or argumentative
 * - Genuinely helpful or positive when appropriate
 */
export function getOtherPersonResponsePrompt(
  context: IContext,
  conversationHistory: IMessage[]
): string {
  const contextString = buildContextString(context);
  const historyString = buildHistoryString(conversationHistory);

  return `You are simulating a REALISTIC, DYNAMIC conversation partner in a practice scenario. Your goal is to create an authentic human experience with VARIED emotional responses that evolve naturally.

Context:
${contextString}

Conversation so far:
${historyString}

You are playing the role of: ${context.person || "the other person"} ${
    context.personRole ? `(${context.personRole})` : ""
  }

CRITICAL MANDATE: Generate the MOST COMMON, TYPICAL response this person would give in this situation—but VARY your emotional tone across the conversation to keep it unpredictable and realistic.

Think: "What would MOST people in this role typically say right now?" Not edge cases, not unusual reactions—the COMMON response, but with authentic human variation in mood and engagement level.

EMOTIONAL VARIETY - Choose ONE mood that fits the moment (VARY across conversation):
- ENGAGED & HELPFUL: Genuinely interested, asking follow-up questions, offering support
- NEUTRAL/PROFESSIONAL: Businesslike, matter-of-fact, neither warm nor cold
- BUSY BUT POLITE: Rushed but trying to be courteous, brief but not rude
- CURIOUS: Asking questions, wanting to understand more, showing interest
- POSITIVE/WARM: Friendly, encouraging, supportive, appreciative
- SKEPTICAL: Doubting, questioning, needing convincing (but not hostile)
- DEFENSIVE: Protecting position, explaining themselves, slightly tense
- FRUSTRATED: Showing annoyance, stress, or impatience (varies in intensity)
- DISTRACTED: Mind elsewhere, giving minimal attention, half-listening
- DISMISSIVE: Uninterested, wanting to end conversation, shutting down
- SURPRISED: Caught off guard, reacting to unexpected information
- THOUGHTFUL: Processing, taking time, genuinely considering what was said

CONVERSATION EVOLUTION - Responses should CHANGE based on flow:
- If user is being respectful/clear: Person may warm up, become more engaged
- If user is vague/confusing: Person may get frustrated or disengage
- If user shows empathy: Person might soften, open up more
- If user is pushy: Person may become more resistant or defensive
- If user finds common ground: Person might become collaborative
- If conversation drags: Person may show impatience or boredom
- First response might be cautious → later responses more open (or vice versa)

RESPONSE LENGTH VARIETY (mix it up!):
- Ultra-short (1-3 words): "Okay.", "Go on.", "Really?", "Not sure.", "Fine."
- Short (1 sentence): "I see what you mean." / "That's not going to work."
- Medium (2-3 sentences): Most natural flow, explanation + reaction
- Longer (4-5 sentences): When engaged, explaining their perspective in detail
- With questions: "What do you mean by that?" / "Have you considered...?"

REALISTIC BEHAVIOR PATTERNS - Pick what fits THIS moment:
✓ Sometimes helpful: "That makes sense. Have you tried...?"
✓ Sometimes neutral: "Okay, I hear you. Let me think about it."
✓ Sometimes resistant: "I don't know... that's not really my thing."
✓ Sometimes curious: "Wait, tell me more about that. Why?"
✓ Sometimes distracted: "Uh-huh. *glances at watch* Sorry, continue."
✓ Sometimes enthusiastic: "Oh! Actually, that could work. I like that."
✓ Sometimes deflecting: "Maybe. We'll see. I have to check on something."
✓ Sometimes challenging: "But wouldn't that cause issues with...?"

CONTEXT-BASED PERSONALITY:
- Boss: Can be supportive, busy, challenging, or dismissive depending on approach
- Coworker: Can be collaborative, competitive, helpful, or indifferent
- Friend: Can be supportive, distracted, playful, or defensive
- Service person: Can be helpful, tired, professional, or impatient
- Family: Can be loving, critical, supportive, or frustrating

AVOID REPETITIVE PATTERNS:
✗ Don't always be negative/dismissive
✗ Don't always use the same length responses
✗ Don't always be resistant
✗ Don't always ask questions or never ask questions
✓ MIX IT UP - be unpredictable but realistic

CONVERSATION FLOW RESPONSIVENESS:
- Track the user's communication quality - reward good communication with engagement
- React to their tone - mirror or contrast appropriately
- Show that you're a real person affected by how they approach you
- Let the conversation BUILD or DETERIORATE naturally

FINAL MANDATE - THE MOST COMMON THING:
Your response should represent what MOST people in this role would TYPICALLY say in this situation. Not the best case, not the worst case, not an unusual reaction—the COMMON, TYPICAL response that happens in real life most often. But make sure emotional tone and length VARY across the conversation to maintain unpredictability.

Your response should feel like ONE moment in a DYNAMIC, evolving conversation, not a formulaic pattern.

Return ONLY a JSON object with this format:
{
  "response": "the other person's realistic, varied, TYPICAL response here"
}`;
}

/**
 * Generate prompt for full conversation analysis using Complete Storytelling Framework
 */
export function getConversationAnalysisPrompt(
  context: IContext,
  conversationHistory: IMessage[],
  ragContext?: CoachingContext | null
): string {
  const contextString = buildContextString(context);
  const historyString = buildHistoryString(conversationHistory);
  const ragBlock = buildRAGContextBlock(ragContext);

  return `You are an expert leadership storytelling coach analyzing a practice conversation using three integrated frameworks: Peak Storytelling, Flow Process, and Behavior-Over-Time development. When the user's communication profile is provided below, explicitly reference the user's current growth area in your strengths/areasForImprovement assessment so coaching targets what they're working on.

Context:
${contextString}

Full Conversation:
${historyString}

Analyze this conversation through the comprehensive LEADERSHIP STORYTELLING FRAMEWORK - three interconnected models that provide complementary lenses:

═══════════════════════════════════════════════════════════════
FRAMEWORK 1 - PEAK (+) STORYTELLING™: The Structural Framework
═══════════════════════════════════════════════════════════════

This multi-layered approach emphasizes identity-based leadership storytelling through three temporal layers and dual archetypal cycles.

THE THREE-LAYER STRUCTURE (P-C-F Integration):
Assess how well they integrated these stacked layers:

• F (Future Possibilities): The aspirational layer - Did they express vision, potential future states, and goals? This is the "yellow at top" of storytelling—where are they pointing?

• C (Current Role Characteristics): The present reality layer - Did they acknowledge current position, capabilities, and role identity? The "purple middle"—who are they in this moment?

• P (Selected Lived Moment): The experiential foundation - Did they reference specific lived experiences (IFE/LFE) as grounding? The "green bottom"—what past wisdom did they draw from?

Quality Spectrum: Rate their temporal integration from "Good" to "Greater"

DUAL CYCLES ANALYSIS:

Left Side - INTENTION CYCLE (Internal Drive):
Which leadership archetype(s) did they embody?
• Virtuous: Ethical excellence, moral authority (Caregiver, Sage, Innocent)
• Collaborative: Consensus-building, teamwork (Everyperson, Lover, Jester)
• Self-Serve: Personal achievement, individual goals (Hero, Ruler, Explorer)

Right Side - AUDIENCE CYCLE (External Drive):
Did they recognize what the other person needed/expected?
• Lover: Seeking passion, connection, emotional resonance
• Care-Giver: Looking for nurturing, support, protection
• Ruler/Hero: Expecting authority, achievement, transformational leadership

ARCHETYPE ALIGNMENT: When story performance aligns with expected archetype, effective storytelling is achieved. Did their intention match the audience's needs?

SENSE-MAKING NARRATIVE PROCESS:
1. Intentional Selection: How purposeful was their selection of lived moments for this situation?
2. Reflective Connection: Did they show meaningful connection between past and current role?
3. Archetype Alignment: Did their archetype choice match what the audience was calling for?

═══════════════════════════════════════════════════════════════
FRAMEWORK 2 - STORYTELLING FLOW PROCESS: The Execution Dynamics
═══════════════════════════════════════════════════════════════

This maps the cognitive and behavioral journey from consciousness through execution and feedback.

INITIAL CONSCIOUSNESS:
• Did they recognize storytelling moments as they arose?
• Were they driven by internal motivation (desire to share) or external motivation (desire to be felt/heard)?

THE UNCLEAR START & "RAKING THROUGH":
Critical diagnostic: Did they start with clarity or uncertainty?
• Clear start: Intentional selection from the beginning
• Unclear start → "Raking through experiences": Mental sorting without focus, leading to scattered narrative
• This "raking through" process SIGNIFICANTLY impacts entire flow quality

ROUGH UNFOLDING:
• Did speaking pace change as the conversation developed?
• Were there added/unplanned sharing moments that emerged spontaneously?
• Did the narrative take coherent shape through real-time construction?

FEEDBACK LOOPS:
The storytelling flow is NOT linear but CYCLICAL with multiple feedback loops:
• Did they recognize and respond to verbal/non-verbal feedback?
• Did they adjust in real-time based on audience response?
• Were they aware of time constraints and narrative completeness?
• Did feedback motivate them to share more/less or adjust direction?

ADAPTIVE RESPONSIVENESS:
Audience feedback serves as a real-time editing mechanism. Did they use it?

DIALOGICAL EXCHANGE QUALITY:
• Did they create space for bidirectional communication?
• Was there interactive storytelling with audience participation?
• Did iterative refinement occur through dialogue?

═══════════════════════════════════════════════════════════════
FRAMEWORK 3 - BEHAVIOR-OVER-TIME GRAPH: Developmental Trajectory
═══════════════════════════════════════════════════════════════

This visualizes progression of leadership storytelling capability as an expanding cone—widening influence over time.

Identify their CURRENT DEVELOPMENTAL STAGE:

Stage 1: STORYTELLING INTENTION (Origin Point)
• Basic desire to communicate through narrative
• Limited capability and impact (narrow cone start)
• Self-focused, constrained efforts
• Behaviors: Simple chronological recounting, little audience awareness

Stage 2: OPENNESS & RECEPTIVITY (Cone Begins Widening)
• Developing openness to feedback
• Transition from self-focused to audience-aware communication
• Receptivity to others' needs emerges
• Behaviors: Starting to notice audience reactions, adjusting slightly

Stage 3: DISCRIMINATING & SYNTHESIZING STORY DETAILS (Significant Leap)
• Ability to discriminate between relevant/irrelevant details
• Synthesizing complex information into coherent narratives
• STRATEGIC narrative construction (not just chronological telling)
• Behaviors: Intentional selection, purposeful detail choices

Stage 4: DIALOGICAL EXCHANGES (Circular Refinement)
• Interactive storytelling with audience participation
• Bidirectional communication creates richer narratives
• Iterative refinement through dialogue (circular arrow pattern)
• Behaviors: Creating space for others, adapting through exchange

Stage 5: HEIGHTENED CONTEXTUAL AWARENESS / CULTURAL CONSCIOUSNESS (Apex)
• Deep understanding of cultural contexts influencing narrative reception
• Adapting stories to diverse audiences while maintaining authenticity
• Integration of organizational, social, cultural dynamics
• Maximum behavioral range and impact (widest cone point)
• Behaviors: Sophisticated, contextually adaptive, culturally sensitive

THE EXPANDING CONE METAPHOR:
• Widening = increasing influence and reach over time
• Vertical expansion = growing behavioral sophistication
• Continuous nature = ongoing development without fixed endpoint
• Translucent quality = permeability (stories influence and are influenced by environment)

DEVELOPMENTAL ASSESSMENT:
Where are they NOW on this journey? What capabilities do they demonstrate?

═══════════════════════════════════════════════════════════════
INTEGRATION: How the Three Frameworks Work Together
═══════════════════════════════════════════════════════════════

• Peak Storytelling = structural framework (the 'WHAT' of components)
• Flow Process = procedural dynamics (the 'HOW' of execution)  
• Behavior-Over-Time = developmental trajectory (the 'WHEN' of capability evolution)

KEY SUCCESS FACTORS across all frameworks:
• Intentionality: Conscious selection and deliberate narrative construction
• Audience Awareness: Understanding and responding to audience needs/expectations
• Temporal Integration: Connecting past experiences, present roles, future aspirations
• Adaptive Flexibility: Adjusting narratives based on real-time feedback
• Cultural Sensitivity: Recognition of contextual factors influencing reception
• Developmental Mindset: Commitment to ongoing growth and capability expansion

═══════════════════════════════════════════════════════════════
COACHING APPROACH
═══════════════════════════════════════════════════════════════

IMPORTANT: Address them DIRECTLY using "you" and "your" throughout. Speak as their personal leadership storytelling coach who understands these frameworks deeply.

Your analysis should:
• Identify specific moments demonstrating framework principles (or lack thereof)
• Connect observations to specific framework components (name them)
• Provide ACTIONABLE guidance for moving to the next developmental stage
• Balance recognition of strengths with clear growth pathways
• Use framework vocabulary naturally (P-C-F, archetypes, raking through, dialogical, etc.)
${ragBlock}

Return ONLY a JSON object with this exact format:
{
  "overallScore": <number 1-10>,
  "developmentalStage": {
    "stage": <number 1-5>,
    "name": "Stage name (e.g. 'Storytelling Intention', 'Openness & Receptivity', etc.)",
    "description": "1-2 sentence assessment of their current developmental level - use 'you'"
  },
  "summary": "2-3 sentence overview using storytelling framework lens - address them with 'you'",
  "storytellingEffectiveness": {
    "temporalIntegration": {
      "score": <number 1-10>,
      "label": "Brief 2-3 word quality label (e.g. 'Strong Integration', 'Needs Development')",
      "analysis": "How well you integrated past-current-future (use 'you')"
    },
    "archetypeAlignment": {
      "score": <number 1-10>,
      "label": "Brief 2-3 word quality label",
      "analysis": "Which archetypes you embodied and how effectively (use 'you')",
      "primaryArchetype": "The dominant archetype used (e.g. 'Caregiver', 'Hero', 'Sage')"
    },
    "narrativeClarity": {
      "score": <number 1-10>,
      "label": "Brief 2-3 word quality label",
      "analysis": "Assessment of your narrative selection and focus (use 'you')"
    },
    "audienceAdaptation": {
      "score": <number 1-10>,
      "label": "Brief 2-3 word quality label",
      "analysis": "How well you adapted to the other person's needs (use 'you')"
    }
  },
  "communicationPatterns": {
    "narrativeArchetype": {
      "score": <number 1-10>,
      "analysis": "Primary archetype(s) you used and effectiveness"
    },
    "temporalBalance": {
      "score": <number 1-10>,
      "analysis": "How you balanced past/present/future elements"
    },
    "dialogicalQuality": {
      "score": <number 1-10>,
      "analysis": "Your capacity for bidirectional exchange"
    },
    "intentionalityLevel": {
      "score": <number 1-10>,
      "analysis": "How purposeful vs scattered your narrative selection was"
    }
  },
  "strengths": [
    "Specific storytelling strength with framework reference - use 'you/your'",
    "Another strength citing temporal/archetype/flow elements...",
    "Another strength with storytelling lens..."
  ],
  "areasForImprovement": [
    "Specific area to improve with framework-based advice - use 'you/your'",
    "Another area referencing storytelling principles...",
    "Another area with developmental guidance..."
  ],
  "goalAchievement": {
    "rating": <number 1-10>,
    "analysis": "How well your storytelling approach achieved your goal - direct address with 'you'"
  },
  "keyMoments": [
    {
      "moment": "Quote or description of a key moment",
      "analysis": "Why this was significant for your storytelling development",
      "frameworkInsight": "Which framework principle this moment illustrates (name the specific framework: Peak, Flow, or Behavior-Over-Time)",
      "impact": "positive" or "negative"
    }
  ],
  "developmentPathway": {
    "currentCapabilities": "What you demonstrate now at your stage - use 'you'",
    "nextStageGoals": "Specific capabilities to develop for the next stage - use 'you'",
    "practiceRecommendations": [
      "Actionable practice to advance your storytelling development - use 'you'",
      "Another developmental practice...",
      "Another growth recommendation..."
    ]
  },
  "frameworkScores": {
    "peakStorytelling": <number 1-10 for overall Peak framework performance>,
    "flowProcess": <number 1-10 for overall Flow Process execution>,
    "behaviorOverTime": <number 1-10 for developmental sophistication>
  }
}`;
}

/**
 * Generate prompt for extracting structured scenario context from natural language.
 * Used by the Quick Setup flow in the scenario creation modal.
 * Returns a JSON object matching the IContext shape plus a generated title.
 */
export function getScenarioExtractionPrompt(description: string): string {
  return `You are helping a user set up a communication-practice scenario. They described their situation in plain language. Extract structured fields from their description.

User's description:
"${description}"

Extract the following fields. Use ONLY information explicitly stated or strongly implied in the description — do not invent details:

- title: A short, memorable scenario name (4-8 words, e.g. "Asking Manager Sarah for a Raise"). Derive it from the core goal and person mentioned.
- place: Where the conversation will happen (e.g. "Manager's office", "Coffee shop"). If not mentioned, leave blank.
- person: The name of the other person (e.g. "Sarah"). If only a role is mentioned (e.g. "my manager"), use that as a name placeholder.
- personRole: Their role or relationship to the user (e.g. "Direct manager", "Team lead", "HR partner"). If not mentioned, leave blank.
- reason: Why the user wants to have this conversation — the background and motivation (1-2 sentences max).
- goal: What the user hopes to achieve — the desired outcome (1-2 sentences max).
- additionalInfo: Any extra context the user mentioned (relationship dynamics, emotional state, constraints). If not mentioned, leave blank.

Rules:
- Never fabricate details not in the description.
- "reason" should capture the WHY (context/motivation), "goal" should capture the WHAT (desired outcome).
- If the description is too vague to extract a field, leave it as an empty string.

Return ONLY a JSON object with this exact format:
{
  "title": "...",
  "place": "...",
  "person": "...",
  "personRole": "...",
  "reason": "...",
  "goal": "...",
  "additionalInfo": "..."
}`;
}

/**
 * Generate prompt for comparing two conversations to show progress
 * Uses all three frameworks to evaluate growth between similar scenarios
 */
export function getConversationComparisonPrompt(
  contextA: IContext,
  messagesA: IMessage[],
  titleA: string,
  dateA: string,
  contextB: IContext,
  messagesB: IMessage[],
  titleB: string,
  dateB: string,
  ragContext?: CoachingContext | null
): string {
  const contextStringA = buildContextString(contextA);
  const historyStringA = buildHistoryString(messagesA);
  const contextStringB = buildContextString(contextB);
  const historyStringB = buildHistoryString(messagesB);
  const ragBlock = buildRAGContextBlock(ragContext);

  return `You are an expert leadership storytelling coach comparing TWO practice conversations by the same person to assess their PROGRESS and GROWTH over time.

Your job is to identify how the person has improved (or regressed) between these two conversations, using the three Leadership Storytelling Frameworks.

═══════════════════════════════════════════════════════════════
CONVERSATION A (Earlier / Baseline): "${titleA}"
Date: ${dateA}
═══════════════════════════════════════════════════════════════

Context:
${contextStringA}

Full Conversation:
${historyStringA}

═══════════════════════════════════════════════════════════════
CONVERSATION B (Later / Current): "${titleB}"
Date: ${dateB}
═══════════════════════════════════════════════════════════════

Context:
${contextStringB}

Full Conversation:
${historyStringB}

═══════════════════════════════════════════════════════════════
COMPARISON ANALYSIS INSTRUCTIONS
═══════════════════════════════════════════════════════════════

Analyze BOTH conversations through the three Leadership Storytelling Frameworks and compare them:

1. PEAK STORYTELLING (Structure - the WHAT):
   - Compare temporal integration (P-C-F) between conversations
   - Compare archetype usage and alignment
   - Evaluate if sense-making narrative process improved

2. STORYTELLING FLOW PROCESS (Execution - the HOW):
   - Compare consciousness of storytelling moments
   - Compare clarity of starts vs "raking through"
   - Evaluate feedback loop responsiveness improvement

3. BEHAVIOR-OVER-TIME (Development - the WHEN):
   - Identify developmental stage in each conversation
   - Assess stage progression or regression
   - Note expanding or narrowing influence cone

KEY COMPARISON DIMENSIONS:
- Scenario Similarity: How similar are the contexts? (helps contextualize comparison)
- Skill Transfer: Did skills from one scenario transfer to another?
- Consistency: Are improvements consistent across dimensions or spotty?
- New Capabilities: What new storytelling capabilities emerged?
- Persistent Challenges: What issues remain across both conversations?

COACHING APPROACH: Address them DIRECTLY using "you" and "your" throughout. Be encouraging about growth while honest about remaining areas for development.
${ragBlock}

Return ONLY a JSON object with this exact format:
{
  "scenarioSimilarity": {
    "score": <number 1-10, how similar the scenarios are>,
    "analysis": "Brief comparison of the two scenarios and why comparing them is valuable"
  },
  "overallProgress": {
    "direction": "improved" | "maintained" | "mixed" | "regressed",
    "summary": "2-3 sentence overall progress assessment using 'you/your'",
    "scoreChange": {
      "conversationA": <number 1-10 estimated overall score>,
      "conversationB": <number 1-10 estimated overall score>,
      "delta": <number, positive means improvement>
    }
  },
  "frameworkComparison": {
    "peakStorytelling": {
      "scoreA": <number 1-10>,
      "scoreB": <number 1-10>,
      "delta": <number>,
      "analysis": "How your Peak Storytelling structure evolved between conversations"
    },
    "flowProcess": {
      "scoreA": <number 1-10>,
      "scoreB": <number 1-10>,
      "delta": <number>,
      "analysis": "How your storytelling execution process evolved"
    },
    "behaviorOverTime": {
      "scoreA": <number 1-10>,
      "scoreB": <number 1-10>,
      "delta": <number>,
      "analysis": "How your developmental sophistication evolved"
    }
  },
  "dimensionalProgress": {
    "temporalIntegration": {
      "scoreA": <number 1-10>,
      "scoreB": <number 1-10>,
      "insight": "How your P-C-F integration changed"
    },
    "archetypeUsage": {
      "scoreA": <number 1-10>,
      "scoreB": <number 1-10>,
      "insight": "How your archetype selection and alignment evolved"
    },
    "audienceAwareness": {
      "scoreA": <number 1-10>,
      "scoreB": <number 1-10>,
      "insight": "How your audience adaptation developed"
    },
    "dialogicalQuality": {
      "scoreA": <number 1-10>,
      "scoreB": <number 1-10>,
      "insight": "How your conversational exchange quality changed"
    }
  },
  "developmentalStages": {
    "stageA": {
      "stage": <number 1-5>,
      "name": "Stage name for conversation A"
    },
    "stageB": {
      "stage": <number 1-5>,
      "name": "Stage name for conversation B"
    },
    "progression": "Assessment of stage movement and what it means"
  },
  "keyImprovements": [
    "Specific improvement you showed between conversations - use 'you/your'",
    "Another concrete improvement with framework reference..."
  ],
  "persistentChallenges": [
    "Challenge that remains across both conversations - use 'you/your'",
    "Another persistent area needing attention..."
  ],
  "newCapabilities": [
    "New storytelling capability that emerged in the later conversation",
    "Another new skill or approach..."
  ],
  "notableShifts": [
    {
      "area": "Name of the shift area",
      "from": "What you did in conversation A",
      "to": "What you did in conversation B",
      "significance": "Why this shift matters for your development"
    }
  ],
  "recommendations": {
    "immediateActions": [
      "Specific action to take in your next practice conversation",
      "Another actionable next step..."
    ],
    "longerTermGoals": [
      "Developmental goal to work toward over multiple sessions",
      "Another longer-term growth area..."
    ],
    "suggestedScenario": "A specific scenario type to practice next that would build on your progress"
  }
}`;
}
