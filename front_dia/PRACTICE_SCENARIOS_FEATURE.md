# Practice Scenarios Feature - Implementation Guide

## Overview
The Practice Scenarios feature is a comprehensive conversational AI interface that allows users to practice workplace conversations in a safe, simulated environment. Users can create custom scenarios or use predefined templates, receive AI-powered suggestions, and get real-time feedback on their communication skills.

## Architecture

### Backend Integration
The frontend integrates with the following backend endpoints:
- `POST /api/conversations` - Create new conversation
- `GET /api/conversations` - Get all user conversations
- `GET /api/conversations/:id` - Get specific conversation
- `POST /api/conversations/:id/start` - Start conversation and get initial suggestions
- `POST /api/conversations/:id/respond` - Submit user response and get AI reply
- `POST /api/conversations/:id/feedback` - Get AI feedback on custom message
- `PATCH /api/conversations/:id/complete` - Mark conversation as complete
- `DELETE /api/conversations/:id` - Delete conversation

### Key Components Created

#### 1. **ScenarioCreationModal.js**
A multi-step modal for creating new practice scenarios:
- Step 1: Conversation title
- Step 2: Location and person details
- Step 3: Reason and goal
- Step 4: Additional context and summary
- Features: Progress indicator, validation, form state management

#### 2. **MessageBubble.js**
Displays individual messages in the conversation:
- Different styles for user vs. other person messages
- Custom message badge indicator
- Timestamp display
- Bubble-style chat interface

#### 3. **SuggestionCard.js**
Displays AI-generated response suggestions:
- Clean card layout
- Tap to select suggestion
- Disabled state during processing

#### 4. **FeedbackModal.js**
Shows AI feedback on custom user messages:
- Constructive feedback display
- Improved suggestion alternatives
- One-tap to use improved suggestion

### Main Screens

#### 1. **scenarios.js** (Practice Scenarios Tab)
Main landing page for practice scenarios:
- **Quick Start Templates**: 4 predefined workplace scenarios
  - Request a Raise
  - Address Missed Deadline
  - Conflict Resolution
  - Feedback Discussion
- **My Scenarios**: List of user's created scenarios
- **Status Indicators**: Draft, In Progress, Completed
- **Create Button**: Opens scenario creation modal
- **Refresh Support**: Pull-to-refresh for updated data

#### 2. **conversations.js** (History Tab)
Conversation history and analytics:
- **Filter Tabs**: All, In Progress, Completed
- **Statistics Dashboard**: 
  - Total sessions count
  - Completed conversations
  - Total messages sent
- **Conversation Cards**: 
  - Shows title, participants, location, goal
  - Message count and last updated date
  - Status indicators
  - Delete functionality
- **Empty States**: Helpful prompts for each filter

#### 3. **conversation/[id].js** (Practice Screen)
Interactive conversation interface:
- **Header**: Shows scenario title, participant, and complete button
- **Context Banner**: Displays location and goal
- **Message Area**: 
  - Scrollable chat history
  - User and AI messages with distinct styling
  - Typing indicator during AI response
- **Suggestion Area**:
  - 3-4 AI-generated response suggestions
  - "Write your own message" option
- **Custom Input Mode**:
  - Text input for custom messages
  - "Get Feedback" button for AI critique
  - "Send" button to proceed
  - "Cancel" to return to suggestions
- **Welcome State**: Friendly introduction for new conversations

## User Flow

### Creating a New Scenario

1. **From Templates**:
   - Navigate to Practice Scenarios tab
   - Tap a template card (e.g., "Request a Raise")
   - Choose "Start Now" for quick start or "Customize" to modify
   - Conversation is created and started automatically

2. **Custom Creation**:
   - Tap "+ New" button in scenarios tab
   - Complete 4-step wizard:
     - Enter conversation title
     - Set location, person name, and role
     - Define reason and goal
     - Add additional context (optional)
   - Tap "Create & Start"
   - Automatically navigates to conversation screen

### Practicing a Conversation

1. **Starting**:
   - Select a scenario from "My Scenarios" or create new
   - View context banner showing location and goal
   - See AI-generated opening suggestions

2. **Responding**:
   - **Option A - Use Suggestion**: Tap any suggestion card to send
   - **Option B - Custom Message**: 
     - Tap "Write your own message"
     - Type custom response
     - Optionally get AI feedback before sending
     - Send message

3. **AI Response**:
   - View typing indicator
   - AI responds as the other person
   - New suggestions appear for next response

4. **Getting Feedback**:
   - In custom message mode, tap "Get Feedback"
   - View constructive AI feedback
   - See improved alternatives
   - Tap any alternative to use it

5. **Completing**:
   - Tap checkmark (✓) button in header
   - Confirm completion
   - Choose to view history or return to scenarios

## Design System Compliance

### Color Scheme
- **Primary (Red)**: `#ee2624` - Action buttons, active states
- **Secondary (Yellow)**: `#faed35` - Highlights, custom message badge
- **Dark**: `#303030` - Primary text
- **Light**: `#d9d9d9` - Borders, subtle elements
- **Success**: `#4CAF50` - Completed status
- **White**: `#ffffff` - Backgrounds

### Typography
- **Title**: 32px, bold
- **Subtitle**: 18px, regular
- **Body**: 16px
- **Small**: 14px
- **Extra Small**: 12px

### Spacing
- **xs**: 4px
- **sm**: 8px
- **md**: 16px
- **lg**: 24px
- **xl**: 32px
- **xxl**: 48px

### Visual Elements
- **Rounded corners**: 8-16px
- **Card shadows**: Subtle elevation
- **Status badges**: Colored circles with icons
- **Progress dots**: Visual step indicators
- **Empty states**: Large emoji, helpful text

## State Management

### Conversation States
- **draft**: Just created, not started
- **active**: Conversation in progress
- **completed**: User marked as finished

### Loading States
- Initial load spinner
- Pull-to-refresh
- Typing indicator
- Button loading states
- Disabled states during processing

### Error Handling
- Network error alerts
- Validation messages
- Graceful fallbacks
- User-friendly error messages

## Best Practices Implemented

### UX Patterns
1. **Progressive Disclosure**: Multi-step form breaks complexity
2. **Immediate Feedback**: Typing indicators, success states
3. **Contextual Help**: Empty states guide users
4. **Consistency**: Matching design patterns across app
5. **Accessibility**: Touch targets, contrast ratios, clear labels

### Performance
1. **Lazy Loading**: Dynamic imports for modals
2. **Optimized Rendering**: Efficient list rendering
3. **Debounced Actions**: Prevents duplicate API calls
4. **Smart Caching**: Reduces unnecessary network requests

### Code Quality
1. **Component Modularity**: Reusable, focused components
2. **Type Safety**: Clear prop interfaces
3. **Error Boundaries**: Graceful error handling
4. **Consistent Styling**: Centralized theme config
5. **Clean Code**: Well-documented, readable

## Testing Recommendations

### Manual Testing Checklist
- [ ] Create scenario from template
- [ ] Create custom scenario via wizard
- [ ] Send AI-suggested response
- [ ] Send custom message
- [ ] Request and view feedback
- [ ] Use improved suggestion from feedback
- [ ] Complete a conversation
- [ ] Delete a conversation
- [ ] View conversation history
- [ ] Filter conversations by status
- [ ] Pull to refresh
- [ ] Navigate between tabs
- [ ] Handle network errors
- [ ] Validate form inputs

### Edge Cases to Test
- Empty conversation list
- Very long conversation threads
- Network disconnection during conversation
- Rapid message sending
- Form validation errors
- Modal dismissal without saving
- Browser back button behavior

## Future Enhancement Ideas

1. **Voice Input**: Record and transcribe responses
2. **Export Transcripts**: Download conversation history
3. **Analytics Dashboard**: Track improvement over time
4. **AI Persona Selection**: Choose different conversation partner styles
5. **Difficulty Levels**: Beginner, intermediate, advanced scenarios
6. **Team Scenarios**: Multi-person conversations
7. **Video Simulation**: Visual practice environment
8. **Reflection Notes**: Add post-conversation thoughts
9. **Gamification**: Badges, streaks, achievements
10. **Collaborative Feedback**: Share with mentors/coaches

## Troubleshooting

### Common Issues

**API Connection Errors**
- Verify backend URL in `front_dia/src/config/api.js`
- Check backend server is running on localhost:4000
- Ensure proper JWT token authentication

**Modal Not Showing**
- Check React Native modal permissions
- Verify state management in parent components

**Messages Not Scrolling**
- Ensure ScrollView ref is properly connected
- Check message array updates trigger re-render

**Suggestions Not Loading**
- Verify conversation status is 'active'
- Check API response structure matches expected format

## Files Modified/Created

### New Files
1. `front_dia/src/components/ScenarioCreationModal.js`
2. `front_dia/src/components/MessageBubble.js`
3. `front_dia/src/components/SuggestionCard.js`
4. `front_dia/src/components/FeedbackModal.js`
5. `front_dia/src/pages/conversation/[id].js`

### Modified Files
1. `front_dia/src/config/api.js` - Added conversation endpoints
2. `front_dia/src/services/api.js` - Added conversationAPI methods
3. `front_dia/src/components/index.js` - Exported new components
4. `front_dia/src/pages/(tabs)/scenarios.js` - Complete redesign
5. `front_dia/src/pages/(tabs)/conversations.js` - Complete redesign

## Deployment Notes

1. **Environment Variables**: Update API_CONFIG.BASE_URL for production
2. **Build Testing**: Test on both iOS and Android devices
3. **Performance**: Monitor API response times for suggestions
4. **Storage**: Consider implementing local caching for offline support
5. **Analytics**: Add tracking for user engagement metrics

---

**Version**: 1.0.0  
**Last Updated**: October 30, 2025  
**Maintained By**: Dialogix Team



