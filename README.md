# OpsPilot AI

> AI-powered DevOps Engineer Platform — Monitor, Analyze, Remediate.

## Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, TypeScript, Tailwind CSS, shadcn/ui |
| Backend | NestJS, PostgreSQL, Redis, Socket.IO |
| AI | OpenRouter (OpenAI, Claude, Gemini, Ollama) |
| ORM | Prisma |
| Auth | JWT + GitHub OAuth |
| Deployment | Docker |

## Quick Start

```bash
# 1. Copy env
cp .env.example .env
# Edit .env with your credentials

# 2. Start all services
docker-compose up -d

# 3. Run migrations
cd backend && npx prisma migrate deploy

# 4. Dev mode (frontend)
cd frontend && npm run dev

# 5. Dev mode (backend)
cd backend && npm run start:dev
```

## Modules
- Dashboard — real-time metrics + activity feed
- Infrastructure — servers, containers, Kubernetes
- Log Center — centralized log streaming + search
- Incident Center — root cause analysis + AI remediation
- AI Assistant — context-aware DevOps copilot
- Alert Center — rules, notifications (Email/Slack/Webhook)
- Monitoring — live CPU/RAM/Disk/Network gauges
- Git Integration — GitHub/GitLab/Bitbucket repos, PRs, deployments
- Integrations — Docker, Prometheus, Loki, Grafana, Slack, Discord
- Audit Logs — full action history
- Settings — AI provider, org, billing, security

## License
MIT
