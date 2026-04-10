# AI Interview System — Nexus AI

## Overview

A full-stack AI-powered interview platform for HR teams and hiring managers to conduct AI-driven job interviews with audio/video analysis, AI-generated questions, and AI evaluation of candidate answers.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/ai-interview)
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM
- **AI**: OpenAI via Replit AI Integrations (gpt-5.2) — no user API key needed
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Features

- AI-generated interview questions (tailored to job role + experience level)
- Live webcam + microphone capture during interviews (WebRTC getUserMedia)
- AI evaluation of each answer (relevance, completeness, clarity, feedback)
- Audio analysis (speaking pace, clarity, sentiment, filler words)
- Video analysis (confidence, eye contact, facial expression, posture)
- Interview reports with overall scores, category breakdowns, recommendation level
- Analytics dashboard (score distribution, top job roles, recent activity)

## Architecture

- `artifacts/ai-interview/` — React/Vite frontend, served at `/`
- `artifacts/api-server/` — Express API server, served at `/api`
- `lib/db/src/schema/` — Drizzle ORM schemas:
  - `interviews.ts` — Interview sessions
  - `questions.ts` — AI-generated questions per interview
  - `answers.ts` — Candidate answers with AI evaluations and audio/video analysis
- `artifacts/api-server/src/lib/ai-service.ts` — OpenAI integration for question generation and answer evaluation
- `lib/api-spec/openapi.yaml` — OpenAPI spec (single source of truth for all API contracts)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/ai-interview run dev` — run frontend locally

## AI Integration

Uses Replit AI Integrations for OpenAI access (no user API key required). 
Environment variables: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY`

## Database

PostgreSQL via Replit built-in database. Tables:
- `interviews` — candidate sessions with status, scores, timestamps
- `questions` — AI-generated interview questions linked to sessions
- `answers` — candidate answers with JSONB columns for audio/video/AI analysis results
