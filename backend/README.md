# Dialogix Backend

Express.js TypeScript backend with MongoDB connection.

## Project Structure

```
src/
├── index.ts              # Entry point
├── config/
│   └── database.ts       # MongoDB connection
├── controllers/          # Request handlers
├── models/              # Database models
├── routes/              # API routes
├── services/            # Business logic
├── middleware/          # Custom middleware
├── types/               # TypeScript types
└── utils/               # Utility functions
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create environment file:

```bash
cp .env.example .env
```

3. Update `.env` with your MongoDB connection string and other configurations.

4. Start development server:

```bash
npm run dev
```

## Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm run start` - Start production server
- `npm run build:watch` - Build with watch mode

## Environment Variables

- `PORT` - Server port (default: 5000)
- `NODE_ENV` - Environment (development/production)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - JWT secret for authentication

## Endpoints

- `GET /health` - Health check
- `GET /api` - API welcome message
