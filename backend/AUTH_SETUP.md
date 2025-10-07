# Authentication Setup Guide

## Overview

The authentication system has been successfully set up with JWT tokens and password hashing using bcryptjs.

## Configuration

### MongoDB Connection

- **Port**: 27018 (configured in `src/config/database.ts`)
- **Database**: dialogix
- **Default URI**: `mongodb://localhost:27018/dialogix`

### Environment Variables

Create a `.env` file in the backend root with the following variables:

```env
PORT=4000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27018/dialogix
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRES_IN=7d
```

## API Endpoints

### Public Endpoints

#### 1. Sign Up

- **Endpoint**: `POST /api/auth/signup`
- **Description**: Register a new user
- **Request Body**:

```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

- **Response**:

```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "user": {
      "id": "user_id",
      "email": "user@example.com",
      "name": "John Doe"
    },
    "token": "jwt_token_here"
  }
}
```

#### 2. Login

- **Endpoint**: `POST /api/auth/login`
- **Description**: Authenticate an existing user
- **Request Body**:

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

- **Response**:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "user_id",
      "email": "user@example.com",
      "name": "John Doe"
    },
    "token": "jwt_token_here"
  }
}
```

### Protected Endpoints

#### 3. Get Current User

- **Endpoint**: `GET /api/auth/me`
- **Description**: Get the currently authenticated user's information
- **Headers**:

```
Authorization: Bearer <jwt_token>
```

- **Response**:

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_id",
      "email": "user@example.com",
      "name": "John Doe"
    }
  }
}
```

## Using the Protect Middleware

To protect any route and require authentication, import and use the `protect` middleware:

```typescript
import { Router } from "express";
import { protect } from "../middleware";

const router = Router();

// Protected route example
router.get("/protected-resource", protect, (req, res) => {
  // req.user contains the authenticated user
  const user = req.user;

  res.json({
    success: true,
    data: {
      message: "This is a protected resource",
      user: user,
    },
  });
});

export default router;
```

## User Model

The User model includes:

- **email**: Unique, required, validated email address
- **password**: Hashed with bcrypt (minimum 6 characters)
- **name**: Required
- **timestamps**: Auto-generated createdAt and updatedAt

### Password Hashing

- Passwords are automatically hashed before saving using bcrypt with a salt rounds of 10
- Password field is excluded by default from queries (select: false)

### Methods

- `comparePassword(candidatePassword: string)`: Compares plain text password with hashed password

## Security Features

1. **Password Hashing**: All passwords are hashed using bcryptjs with salt rounds of 10
2. **JWT Tokens**: Secure token-based authentication
3. **Token Verification**: The protect middleware verifies JWT tokens on protected routes
4. **Password Excluded**: Password field is not returned in API responses by default
5. **Email Validation**: Email addresses are validated using regex pattern

## Testing the API

### Using curl:

```bash
# Sign up
curl -X POST http://localhost:4000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","name":"Test User"}'

# Login
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Get current user (replace YOUR_TOKEN with the token from login/signup)
curl http://localhost:4000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## File Structure

```
backend/
├── src/
│   ├── config/
│   │   └── database.ts          # MongoDB connection config
│   ├── models/
│   │   ├── User.ts              # User model with password hashing
│   │   └── index.ts             # Model exports
│   ├── controllers/
│   │   └── authController.ts    # Auth controller (signup, login, getMe)
│   ├── middleware/
│   │   ├── auth.ts              # Protect middleware for JWT verification
│   │   └── index.ts             # Middleware exports
│   ├── routes/
│   │   ├── authRoutes.ts        # Auth routes
│   │   └── index.ts             # Main routes
│   └── index.ts                 # Server entry point
```

## Starting the Server

Make sure MongoDB is running on port 27018, then:

```bash
# Install dependencies (if not already done)
npm install

# Start development server
npm run dev

# Or build and start production server
npm run build
npm start
```

The server will start on port 4000 (or the PORT specified in .env).

## Testing

Basic tests are included to verify the authentication endpoints work correctly.

```bash
# Run tests once
npm test

# Run tests in watch mode
npm run test:watch
```

The tests cover:

- User signup with validation
- User login with authentication
- Protected routes with JWT verification
- Error handling for invalid inputs

See `TEST_GUIDE.md` for detailed testing documentation.
