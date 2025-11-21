# New Conversation API Endpoints

All endpoints require authentication via Bearer token.

Base URL: `/api/conversations`

---

## 1. End Conversation

**PATCH** `/api/conversations/:id/end`

Ends an active conversation and marks it as inactive.

### Response (200)

```json
{
  "success": true,
  "message": "Conversation marked as inactive",
  "data": {
    "_id": "string",
    "status": "inactive",
    "userId": "string",
    "title": "string",
    "context": "string",
    "messages": []
  }
}
```

### Error Response (404)

```json
{
  "success": false,
  "message": "Conversation not found"
}
```

---

## 2. Add Conversation Notes

**PATCH** `/api/conversations/:id/notes`

Adds or updates notes for an inactive conversation.

### Request Body

```json
{
  "notes": "string (required)"
}
```

### Response (200)

```json
{
  "success": true,
  "message": "Notes added successfully",
  "data": {
    "_id": "string",
    "notes": "string",
    "status": "inactive",
    "..."
  }
}
```

### Error Responses

**400 - Missing notes**

```json
{
  "success": false,
  "message": "Notes are required"
}
```

**400 - Not inactive**

```json
{
  "success": false,
  "message": "Notes can only be added to inactive conversations"
}
```

**404 - Not found**

```json
{
  "success": false,
  "message": "Conversation not found"
}
```

---

## 3. Add Conversation Rating

**PATCH** `/api/conversations/:id/rating`

Adds or updates a rating (1-5) for an inactive conversation.

### Request Body

```json
{
  "rating": "number (required, 1-5)"
}
```

### Response (200)

```json
{
  "success": true,
  "message": "Rating added successfully",
  "data": {
    "_id": "string",
    "rating": "number",
    "status": "inactive",
    "..."
  }
}
```

### Error Responses

**400 - Invalid rating**

```json
{
  "success": false,
  "message": "Rating must be between 1 and 5"
}
```

**400 - Not inactive**

```json
{
  "success": false,
  "message": "Rating can only be added to inactive conversations"
}
```

**404 - Not found**

```json
{
  "success": false,
  "message": "Conversation not found"
}
```

---

## 4. Analyze Conversation

**POST** `/api/conversations/:id/analyze`

Generates comprehensive AI analysis of a completed conversation.

### Response (200)

```json
{
  "success": true,
  "data": {
    "conversationId": "string",
    "conversationTitle": "string",
    "messageCount": "number",
    "analysis": {
      "overallAssessment": "string",
      "strengths": ["string", "string", "..."],
      "areasForImprovement": ["string", "string", "..."],
      "keyTakeaways": ["string", "string", "..."],
      "practiceRecommendations": ["string", "string", "..."]
    }
  }
}
```

### Error Responses

**400 - Empty conversation**

```json
{
  "success": false,
  "message": "Cannot analyze an empty conversation"
}
```

**404 - Not found**

```json
{
  "success": false,
  "message": "Conversation not found"
}
```

---

## General Error Response (500)

All endpoints may return a 500 error:

```json
{
  "success": false,
  "message": "Error description",
  "error": "Error details"
}
```
