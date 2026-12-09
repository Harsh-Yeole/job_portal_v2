# Job Portal Backend (Modular Monolith)

Node.js + TypeScript backend for a Job Portal using Express v5, PostgreSQL (`pgvector`), Drizzle ORM, Redis + BullMQ, Cloudinary, Nodemailer, and Google Gemini Embeddings (`@google/genai`).

## Project Structure

```text
src/
├── config/          # Environment validation (Zod)
├── db/              # Drizzle PostgreSQL client and schema
├── middleware/      # Express v5 error handler, JWT auth, RBAC, Multer, Zod validation
├── modules/
│   ├── auth/        # Signup, login, refresh rotation, logout
│   ├── users/       # Profile update & Cloudinary photo upload
│   ├── companies/   # Company creation & listing
│   ├── jobs/        # Job CRUD, Postgres FTS search, Gemini + pgvector recommendations
│   └── applications/# Job applications, recruiter review & status email notifications
├── queues/          # BullMQ queues and workers (embeddings + email)
├── utils/           # Crypto, JWT, Cloudinary, resume parser, embeddings, mailer
├── app.ts           # Express v5 application setup
├── server.ts        # HTTP server + embedded workers entrypoint
└── workers.ts       # Standalone BullMQ worker process entrypoint
```

## Quick Start

1. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
2. Start PostgreSQL (`pgvector/pgvector:pg16`) and Redis:
   ```bash
   docker compose up -d
   ```
3. Install dependencies and run migrations:
   ```bash
   npm install
   npm run db:migrate
   ```
4. Start the API server:
   ```bash
   npm run dev
   ```
   Optionally run BullMQ workers in a dedicated process (`RUN_WORKERS_IN_PROCESS=false`):
   ```bash
   npm run worker
   ```
