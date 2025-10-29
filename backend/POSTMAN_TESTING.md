# Postman Testing Guide - Conversation Feature

## Prerequisites

1. Backend server running: `npm run dev` (default: http://localhost:4000)
2. OpenAI API key added to `.env` file
3. MongoDB running

## Setup in Postman

### Environment Variables (Optional but Recommended)

Create a Postman environment with:

- `base_url`: `http://localhost:4000`
- `token`: (will be set after login)
- `conversation_id`: (will be set after creating conversation)

---

## Step 1: Register/Login (Get Auth Token)

### Register New User

**POST** `{{base_url}}/api/auth/register`

**Body (JSON):**

```json
{
  "email": "test@example.com",
  "password": "password123",
  "name": "Test User"
}
```

**Response:**

```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "...",
    "email": "test@example.com",
    "name": "Test User"
  }
}
```

💡 **Save the token** - Copy the `token` value and use it in all subsequent requests!

### OR Login

**POST** `{{base_url}}/api/auth/login`

**Body (JSON):**

```json
{
  "email": "test@example.com",
  "password": "password123"
}
```

---

## Step 2: Create a Conversation

**POST** `{{base_url}}/api/conversations`

**Headers:**

```
Authorization: Bearer YOUR_TOKEN_HERE
Content-Type: application/json
```

**Body (JSON) - Example 1: Job Raise**

```json
{
  "title": "Ask for a raise",
  "context": {
    "place": "Office, Sarah's room",
    "person": "Sarah Johnson",
    "personRole": "Manager",
    "reason": "Discuss salary increase",
    "goal": "Get a 15% raise",
    "additionalInfo": "I've been working here for 2 years with excellent performance reviews"
  }
}
```

**Body (JSON) - Example 2: Dating**

```json
{
  "title": "Ask someone out",
  "context": {
    "place": "Coffee shop",
    "person": "Alex",
    "personRole": "Coworker from marketing",
    "reason": "Want to ask them out on a date",
    "goal": "Get them to agree to dinner this weekend",
    "additionalInfo": "We've been chatting casually for a few weeks and seem to have good chemistry"
  }
}
```

**Body (JSON) - Example 3: School/Teacher**

```json
{
  "title": "Request deadline extension",
  "context": {
    "place": "After class, Professor's office",
    "person": "Professor Martinez",
    "personRole": "Computer Science Professor",
    "reason": "Need extension on final project",
    "goal": "Get 1 week extension without penalty",
    "additionalInfo": "I've had a family emergency and have been a good student all semester"
  }
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "_id": "65abc123...",
    "userId": "...",
    "title": "Ask for a raise",
    "context": { ... },
    "messages": [],
    "status": "draft",
    "createdAt": "2025-10-29T...",
    "updatedAt": "2025-10-29T..."
  }
}
```

💡 **Save the conversation \_id** - You'll need it for all following requests!

---

## Step 3: Start the Conversation

**POST** `{{base_url}}/api/conversations/YOUR_CONVERSATION_ID/start`

**Headers:**

```
Authorization: Bearer YOUR_TOKEN_HERE
```

**No Body Required**

**Response:**

```json
{
  "success": true,
  "data": {
    "conversation": {
      "_id": "...",
      "status": "active",
      ...
    },
    "suggestions": [
      "Hi Sarah, do you have a few minutes to talk?",
      "Good morning Sarah, I'd like to discuss my career development with you.",
      "Hey Sarah, could we schedule some time to talk about my compensation?",
      "Hi Sarah, I was hoping to have a conversation about my role and contributions."
    ]
  }
}
```

💡 **Now you have AI suggestions!** Choose one or write your own.

---

## Step 4A: Submit a Suggested Response

**POST** `{{base_url}}/api/conversations/YOUR_CONVERSATION_ID/respond`

**Headers:**

```
Authorization: Bearer YOUR_TOKEN_HERE
Content-Type: application/json
```

**Body (JSON):**

```json
{
  "message": "Hi Sarah, do you have a few minutes to talk?",
  "isCustomMessage": false
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "conversation": {
      "_id": "...",
      "messages": [
        {
          "role": "user",
          "content": "Hi Sarah, do you have a few minutes to talk?",
          "isCustomMessage": false,
          "timestamp": "..."
        },
        {
          "role": "other",
          "content": "Of course! Come on in and have a seat. What's on your mind?",
          "timestamp": "..."
        }
      ],
      ...
    },
    "otherPersonResponse": "Of course! Come on in and have a seat. What's on your mind?",
    "nextSuggestions": [
      "I wanted to discuss my compensation and the value I've been bringing to the team.",
      "I've been thinking about my career growth here and would love your input.",
      "I'd like to talk about my performance and how that might reflect in my compensation."
    ]
  }
}
```

---

## Step 4B: Get Feedback on Custom Message (Optional)

If you want to write your own message instead of using suggestions:

**POST** `{{base_url}}/api/conversations/YOUR_CONVERSATION_ID/feedback`

**Headers:**

```
Authorization: Bearer YOUR_TOKEN_HERE
Content-Type: application/json
```

**Body (JSON):**

```json
{
  "message": "I need more money now"
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "originalMessage": "I need more money now",
    "feedback": "Your message is very direct but may come across as demanding. Consider framing this more professionally by highlighting your contributions and asking for a discussion rather than making a demand.",
    "improvedSuggestions": [
      "I'd like to discuss my compensation based on the value I've been contributing.",
      "Could we talk about reviewing my salary? I believe my work has shown significant impact.",
      "I was hoping we could have a conversation about adjusting my compensation to reflect my contributions."
    ]
  }
}
```

💡 After feedback, pick an improved version and use **Step 4A** to submit it with `"isCustomMessage": true`

---

## Step 5: Continue the Conversation

Keep using **Step 4A** (respond) or **Step 4B** (feedback) to continue the conversation.

Each response will give you:

- The other person's reply
- New AI suggestions for your next message

---

## Additional Endpoints

### Get All Your Conversations

**GET** `{{base_url}}/api/conversations`

**Headers:**

```
Authorization: Bearer YOUR_TOKEN_HERE
```

### Get Single Conversation

**GET** `{{base_url}}/api/conversations/YOUR_CONVERSATION_ID`

**Headers:**

```
Authorization: Bearer YOUR_TOKEN_HERE
```

### Mark Conversation as Complete

**PATCH** `{{base_url}}/api/conversations/YOUR_CONVERSATION_ID/complete`

**Headers:**

```
Authorization: Bearer YOUR_TOKEN_HERE
```

### Delete Conversation

**DELETE** `{{base_url}}/api/conversations/YOUR_CONVERSATION_ID`

**Headers:**

```
Authorization: Bearer YOUR_TOKEN_HERE
```

---

## Complete Test Flow Example

Here's a complete sequence to test:

1. **Register**: POST `/api/auth/register`

   - Get token from response

2. **Create Conversation**: POST `/api/conversations`

   - Body: Context about asking boss for raise
   - Get conversation ID from response

3. **Start**: POST `/api/conversations/{id}/start`

   - Get 4 initial suggestions

4. **Respond #1**: POST `/api/conversations/{id}/respond`

   - Pick first suggestion
   - Get Sarah's response + new suggestions

5. **Feedback**: POST `/api/conversations/{id}/feedback`

   - Try custom message: "I deserve more money"
   - Get feedback + improved versions

6. **Respond #2**: POST `/api/conversations/{id}/respond`

   - Use improved suggestion
   - Get Sarah's response + new suggestions

7. **Respond #3**: POST `/api/conversations/{id}/respond`

   - Continue conversation
   - Get response

8. **View**: GET `/api/conversations/{id}`

   - See full conversation history

9. **Complete**: PATCH `/api/conversations/{id}/complete`

   - Mark as done

10. **List All**: GET `/api/conversations`
    - See all your conversations

---

## Testing Tips

✅ **Use Postman Collections**: Save all these requests in a collection
✅ **Use Variables**: Set `{{base_url}}`, `{{token}}`, `{{conversation_id}}`
✅ **Check Console**: Watch your backend console for AI request logs
✅ **Test Different Contexts**: Try workplace, dating, school scenarios
✅ **Test Custom Messages**: Try both good and bad custom messages to see feedback

## Troubleshooting

❌ **401 Unauthorized**: Check your Bearer token is correct
❌ **404 Not Found**: Verify conversation ID is correct
❌ **500 with OpenAI error**: Check your OPENAI_API_KEY in .env
❌ **Connection refused**: Make sure backend is running on port 4000

---

## Environment Variables in Postman

Create a new environment and add:

| Variable        | Initial Value         | Current Value         |
| --------------- | --------------------- | --------------------- |
| base_url        | http://localhost:4000 | http://localhost:4000 |
| token           |                       | (paste after login)   |
| conversation_id |                       | (paste after create)  |

Then use `{{base_url}}`, `{{token}}`, etc. in your requests!
