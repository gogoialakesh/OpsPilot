# OpsPilot AI — Project Context & Architecture Guidelines

This file provides immediate architectural and conceptual context for any AI coding assistant interacting with this workspace. Do not scan the entire codebase; refer to this specification for a full concept mapping.

---

## 🚀 Project Overview
OpsPilot AI is an enterprise-grade AI-powered DevOps platform that monitors infrastructure, aggregates logs, analyzes incidents, detects root causes, and assists with container operations. It is **not** a basic chatbot; it is a full-featured DevOps dashboard with an embedded AI assistant.

---

## 🛠 Tech Stack
- **Frontend**: Next.js 15 (Turbopack, App Router), React, TypeScript.
- **Styling**: Tailwind CSS v4 configured via CSS variables (`@theme` in `globals.css`).
- **AI Engine**: OpenRouter API (`poolside/laguna-xs-2.1:free` default) configured via Next.js server-side API streaming.
- **Backend**: NestJS, PostgreSQL, Prisma ORM (20+ schema models), Redis, Docker.

---

## 📂 Core Folder Map
```
opspilot/
├── frontend/
│   ├── .env.local              # Local keys (OPENROUTER_API_KEY)
│   ├── src/app/
│   │   ├── (auth)/             # Login, signup, forgot-password
│   │   ├── (dashboard)/        # Main app dashboard pages
│   │   │   ├── ai/             # Real-time streaming AI Chat Page
│   │   │   ├── infrastructure/ # Servers, Containers, Kubernetes views
│   │   │   ├── logs/           # Live log stream
│   │   │   ├── incidents/      # Root-cause analysis console
│   │   │   ├── monitoring/     # Recharts real-time charts (CPU, memory, etc.)
│   │   │   └── settings/       # Profile, Billing, AI Settings
│   │   ├── api/
│   │   │   └── ai/
│   │   │       ├── chat/       # Server-side OpenRouter stream endpoint
│   │   │       └── models/     # Available model options
│   │   └── lib/
│   │       └── mock-data.ts    # Rich realistic mock datasets
└── backend/
    ├── prisma/schema.prisma    # Complete database schema models
    └── src/                    # NestJS API skeleton structure
```

---

## 🤖 AI Streaming Architecture
1. **Frontend Request**: The AI Assistant page (`/ai/page.tsx`) sends a chat message history to `/api/ai/chat`.
2. **Context Enrichment**: The route handler in `api/ai/chat/route.ts` retrieves the latest infrastructure state (mock data for now) and injects it directly into the AI's **System Prompt** so the model acts with full real-time awareness.
3. **OpenRouter streaming**: The route sends a POST to OpenRouter using `process.env.OPENROUTER_API_KEY` with `stream: true`.
4. **SSE Forwarding**: The response is streamed back to the user via Server-Sent Events (SSE), keeping API keys secure on the server side.

---

## 🎨 Design System & Colors
- **Aesthetic**: Minimal, dark, enterprise (resembling Vercel, Linear, Datadog).
- **Background**: `#09090B`
- **Cards**: `#18181B`
- **Border**: `#27272A`
- **Primary Accent**: `#2563EB` (Blue)
- **Typography**: Inter (UI) + JetBrains Mono (Code & Logs).
- **Custom Classes**: Defined in `globals.css` (e.g., `.glass`, `.btn-primary`, `.stat-card`, `.badge-critical`).

---

## 🛠️ Implemented Systems (100% Workable Stack)

### 1. Database & Seeding
- **Postgres Port**: Shifted host port to `5439` (`5439:5432` docker mapping) to avoid conflicts with native PostgreSQL 18.
- **Admin credentials**: Seeded with:
  - **Email**: `admin@acme.com`
  - **Password**: `password123`
- **Tables**: Built using Prisma Client version `5.22.0` mirroring the full layout schema.

### 2. Live JWT Authentication
- **Login & Signup pages**: Fully wired to NestJS `/auth/login` and `/auth/register`.
- **Token Storage**: Saved as `token` in `localStorage` and dynamically injected in Axios headers as `Bearer <token>` on all requests.

### 3. Dynamic Local PC Monitoring
- **System metrics**: CPU ticks (`os.cpus()`), Memory usage (`os.totalmem()`), and Disk size (using macOS command `df -g /`) are queried in real-time.
- **Process List**: Live query executes macOS shell command `ps -A -o %cpu,%mem,pid,comm | sort -nr | head -10` to get actual running processes in the dashboard.
- **Container Control**: Lists running docker containers (`docker ps`) and executes `docker restart <container>` on actions.

### 4. Git Account Connection (GitHub API Integration)
- **GitHub scan**: When the user enters their GitHub username (e.g. `alakeshgogoi`), the NestJS backend fetches public repositories from the GitHub API (`https://api.github.com/users/{username}/repos`) and saves repository records to the database.
- **Deployment logs**: Triggering a build (`POST /api/git/repositories/:repoId/deploy`) registers deployment logs dynamically in the database.

### 5. Alert Center
- **Dynamic Header Count**: Query `AlertsService.getAlerts()` dynamically to find active `FIRING` alerts. Shows active alert count in header layout and polls database every 5 seconds.
- **Resolve Alerts**: Green check mark button (`POST /alerts/:id/resolve`) resolves alert status in the database.

