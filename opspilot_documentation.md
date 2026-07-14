# OpsPilot AI — Complete System Documentation

This document provides a comprehensive technical overview of the OpsPilot AI DevOps dashboard, covering the backend API structure, authentication patterns, real-time streaming AI chat, container monitoring, alert rules validation, incident lifecycle, and the global audit logging engine.

---

## 🛠️ Tech Stack & Ports
- **Frontend**: Next.js 15 (Turbopack, App Router, React, TypeScript).
- **Frontend URL**: `http://localhost:3002` (port 3000 fallback).
- **Backend**: NestJS, PostgreSQL (Prisma ORM), Redis, Docker.
- **Backend API URL**: `http://localhost:3001/api`
- **Database Port**: Host port `5439` mapped to container `5432`.

---

## 🔐 Authentication & Session Flow
OpsPilot utilizes standard JWT authentication.
1. **Login & Registration**: Auth endpoints `/api/auth/login` and `/api/auth/register` generate an Access Token.
2. **Local Storage**: The access token is saved as `token` in `localStorage` on the client.
3. **Authorization Header**: Axios instances inject the token under the `Authorization: Bearer <token>` header for all backend requests.
4. **JWT Verification**: The NestJS JwtStrategy decrypts the sub (userId) and organizationId payload, attaching them directly to `req.user`.
5. **Logout Flow**: The Sidebar logout button triggers `handleLogout()`, removing the `token` from `localStorage` and redirecting back to `/login`.

---

## 📊 Core Modules & Workflows

```mermaid
graph TD
  User[Developer Browser] -->|REST / SSE| FE[Next.js Frontend]
  FE -->|JWT Auth Header| Nest[NestJS Backend API]
  Nest -->|Prisma Client| PG[(PostgreSQL DB)]
  Nest -->|Query System Metrics| OS[OS / Process Monitor]
  Nest -->|Docker API / execSync| Docker[Docker Daemon]
  Nest -->|Secure Request| OpenRouter[OpenRouter API]
```

### 1. Database Schema & Admin Access
- **Prisma Schema**: The database model defines structures for Organizations, Users, Deployments, Incidents, Alert Rules, Git Integrations, and Audit Logs.
- **Default Seed User**:
  - **Email**: `admin@acme.com`
  - **Password**: `password123`

### 2. Live PC & Process Monitoring
- **System Metrics**: Custom methods query real-time ticks via NodeJS `os.cpus()`, `os.totalmem()`, and disk size via macOS `df -g /` commands.
- **Process List**: Live query executes macOS shell command:
  ```bash
  ps -A -o %cpu,%mem,pid,comm | sort -nr | head -10
  ```
- **Docker Containers**: Lists all running and stopped containers using:
  ```bash
  docker ps -a
  ```
  Exposes a POST `/infrastructure/containers/:id/restart` mapping to trigger safe container restarts via:
  ```bash
  docker restart <containerId>
  ```

### 3. Git Integration & Secure Manual Deployments
- **Account Connection**: Users link Githup profiles. The NestJS backend requests public repositories from the GitHub API and commits them to the database.
- **Deployment Control**: Secures POST `/git/repositories/:repoId/deploy` by verifying that the repository ID belongs strictly to the user's logged-in organization context (`organizationId`), throwing a `NotFoundException` if unauthorized.

### 4. Incident Management & Automated RCAs
- **Incident Creation**: Users can create incidents via custom frontend modals, which map to POST `/incidents` in the backend.
- **Root Cause Analysis (RCA)**: The AI Engine evaluates active incidents, logs trace events, and streams AI assistance recommendations to resolve the incident using server-sent event streams.
- **Resolve & Apply Fix**: Users can mark incidents resolved or click **Apply Fix** which executes the recommended resolution and updates the incident status.

### 5. Alert Center
- **Alert Rule Mutations**: Ensures that mutations (such as deleting rules or updating conditions) enforce ownership filters:
  ```typescript
  where: { id: ruleId, organizationId: orgId }
  ```
- **Resolving Alerts**: Clicking the green check mark resolves active `FIRING` alerts. The frontend polls `/alerts` every 5 seconds to keep the header notification count updated.

### 6. Global Audit Logging
The global `AuditModule` records critical actions executed inside the console.
- **Logging Interface**:
  ```typescript
  async logAction(orgId, userId, action, resource, resourceId, ipAddress)
  ```
- **Supported Audit Actions**:
  - `CONTAINER_RESTARTED`
  - `ALERT_RESOLVED`
  - `INCIDENT_CREATED`
  - `INCIDENT_RESOLVED`
  - `DEPLOYMENT_TRIGGERED`
- **Frontend Audit Timeline**: The audit page fetches this history via `GET /users/me` and `GET /audit` to show chronological events, user details, and client details.
