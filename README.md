# TaskFlow

Project management web application built with **Next.js (App Router)** and **React** for the Web Programming course (seventh semester), Universidad Central del Ecuador.

Teams create projects, split them into tasks, assign people, follow their status and receive real-time notifications.

**Team:** Joel Paredes · Jhon Avila · Julian Guevara · Steven Morales

## Features

| Area | Implementation |
|---|---|
| Authentication | Login / sign-out, server-side sessions in an HttpOnly cookie, scrypt password hashing |
| Authorization | Two roles: `admin` (users, delete projects) and `member` |
| CRUD | Users, projects and tasks (related entities) persisted in PostgreSQL |
| Forms | React Hook Form (login, project, task) and Formik (new user), with client and server validation |
| Search | Text search, status/priority filters and pagination |
| Dashboard | SSR panel with summary indicators |
| Real time | WebSocket notifications (`/ws`) for project and task changes |
| Rendering | SSR, SSG, ISR, CSR and a Jamstack module |
| Communication | REST, WebSocket, Webhook, GraphQL, gRPC and SOAP |
| UI/UX | Tailwind CSS, mobile-first responsive layout, persistent dark mode, design-system components, accessibility |
| Assistant | Rule-based priority suggestion for tasks (documented prototype) |

## Technologies

Next.js 16 · React 19 · TanStack Query · Zustand · React Hook Form · Formik · Tailwind CSS 4 · Chakra UI · Material UI · PostgreSQL 16 (`pg`) · `ws` · `graphql` · `@grpc/grpc-js` · Docker Compose · Node.js test runner

## Requirements

- Node.js 20.9 or newer
- Docker (for PostgreSQL or the whole stack), or an existing PostgreSQL 16 server

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Configure the environment (edit every "change-me" value)
cp .env.example .env

# 3. Start PostgreSQL
docker compose up -d db

# 4. Create the schema and the initial data (admin and member users)
npm run db:init

# 5. Build and start (the database must be running during the build: /reports is prerendered)
npm run build
npm start
```

Open http://localhost:3000 and sign in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (administrator) or `SEED_MEMBER_EMAIL` / `SEED_MEMBER_PASSWORD` (member) from your `.env`.

Development mode: `npm run dev`.

## Run with Docker

The whole stack (application + PostgreSQL) runs with Docker Compose. Only Docker is needed; Node.js is not.

```bash
cp .env.example .env          # edit every "change-me" value
docker compose up -d --build  # builds the image and starts both containers
docker compose ps             # both services should become "healthy"
docker compose logs -f app    # follow the application log
```

Open http://localhost:3000. The ports are published only on `127.0.0.1`; set `APP_PORT` or `POSTGRES_PORT` in `.env` if 3000 or 5432 are already in use.

What happens when the `app` container starts (`docker/entrypoint.sh`):

1. Compose waits until the database health check passes (`depends_on: condition: service_healthy`).
2. `db/init.mjs` applies the schema and, only on an empty database, inserts the seed data in one transaction. A PostgreSQL advisory lock makes instances that start at the same time take turns.
3. `exec node server.mjs` replaces the shell, so Node.js runs as PID 1 and receives the stop signal from Docker.

### Image

The `Dockerfile` is a multi-stage build on `node:22-alpine`:

| Stage | Purpose |
|---|---|
| `deps` | Installs all dependencies with `npm ci` (cached while `package-lock.json` does not change) |
| `build` | Runs `next build`; `/reports` is prerendered without a database |
| `runtime` | Production dependencies and the build output only; runs as the non-root `node` user |

`.dockerignore` keeps `.env`, `node_modules`, `.next`, `.git` and the tests out of the image, so no secret is ever copied into it. Secrets are passed at run time with `env_file`.

### Health check

`GET /api/health` runs `SELECT 1` against PostgreSQL with a 2-second timeout:

| Status | Body |
|---|---|
| 200 | `{"status":"ok","database":"up","checkedAt":"..."}` |
| 503 | `{"status":"error","database":"down"}` |

The image `HEALTHCHECK` and the load balancer target group use this endpoint to stop sending traffic to an unhealthy instance.

### Several instances

Real-time events travel through PostgreSQL `LISTEN/NOTIFY` (`src/lib/events.js`): a change saved on one instance reaches the WebSocket clients of every instance behind the load balancer.

### Publish to Docker Hub

```bash
docker login
npm run docker:push:qa     # <DOCKER_IMAGE>:qa and <DOCKER_IMAGE>:<commit>
npm run docker:push:prod   # only after the release is approved
```

Set `DOCKER_IMAGE=<docker-hub-user>/taskflow` in `.env`. The script refuses to run with uncommitted changes, so the `<commit>` tag always matches the code inside the image. The image is built for `linux/amd64` (AWS EC2). On Windows PowerShell, use `npm.cmd` if script execution is disabled.

A server only needs to pull and run the image:

```bash
docker pull <docker-hub-user>/taskflow:qa
```

## Prototypes

The wireframes of the main screens, on desktop and mobile, are in [`docs/prototypes/wireframes.svg`](docs/prototypes/wireframes.svg). They were drawn at the end of the project from the delivered screens.

The clickable prototype, on desktop and mobile, is in [Figma](https://www.figma.com/design/AC1NnIaHTXhipCG6b6c3AG).

## Pages and rendering strategies

| Route | Strategy | Where / when it is generated |
|---|---|---|
| `/about` | SSG | `dynamic = 'force-static'`; built once by `next build` |
| `/reports` | ISR | `revalidate = 30`; prerendered at build time, regenerated in the background |
| `/dashboard` | SSR | Rendered on the server on every request with data queried from PostgreSQL |
| `/projects`, `/projects/[id]`, `/users` | CSR | Data requested from the browser with TanStack Query |
| `jamstack/` | Jamstack | Prebuilt static HTML + browser call to `/api/public/stats`, served by a separate static server |
| `/demos/chakra`, `/demos/mui` | CSR | Chakra UI and Material UI demonstration modules |

The project uses the **App Router** (`src/app`): pages are Server Components by default, `'use client'` marks interactive screens, and the rendering mode is chosen with route segment options (`dynamic`, `revalidate`) instead of the Pages Router functions `getServerSideProps` / `getStaticProps`.

## REST API

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/login`, `/api/auth/logout` | Public / session |
| GET | `/api/auth/me`, `/api/dashboard` | Session |
| GET, POST | `/api/projects?q=&status=&page=&pageSize=` | Session |
| GET, PUT, DELETE | `/api/projects/:id` | PUT: owner or admin · DELETE: admin |
| GET, POST | `/api/tasks?projectId=&q=&status=&priority=&page=` | Session |
| GET, PUT, DELETE | `/api/tasks/:id` | DELETE: project owner or admin |
| GET, POST | `/api/users` | GET: session (members only get id and name) · POST: admin |
| PUT, DELETE | `/api/users/:id` | Admin |
| GET | `/api/public/stats` | Public, CORS limited to `JAMSTACK_ORIGIN` |
| POST | `/api/ai/suggest` | Session |

Errors always use the format `{ "error": { "code", "message", "details" } }`.

## Communication modules

**WebSocket** – the custom server (`server.mjs`) accepts connections at `/ws` only with a valid session cookie and broadcasts `project.*` and `task.*` events. The browser shows them in the notification bell and refreshes its data.

**Webhook** – `POST /api/webhooks/git` receives `push` events from a Git provider. It checks the HMAC-SHA256 signature (`X-Webhook-Signature-256`), the event type and the delivery id (replays are ignored), and closes every task referenced as `closes #<id>` or `fixes #<id>` in the commit messages.

```bash
npm run webhook:send -- "Finish home page, closes #2"
```

**GraphQL** – `POST /api/graphql` (session required). Schema in `src/lib/graphql-schema.js`.

```graphql
query { projects(status: "active") { name progress tasks { id title status } } }
mutation { createTask(projectId: 1, title: "Write tests", priority: "high") { id title status } }
```

**gRPC** – independent demonstration between two services that share `grpc/proto/taskstats.proto`: the stats service (`grpc/server.mjs`, reads PostgreSQL) and the report service (`grpc/client.mjs`). It includes a unary call and a server-streaming call.

```bash
npm run grpc:server          # terminal 1
npm run grpc:client -- 1     # terminal 2
```

**SOAP** – `ProjectStatusService` with the operation `GetProjectStatus`. The WSDL contract is at `GET /api/soap/project-status?wsdl`; requests need the `X-API-Key` header (`SOAP_API_KEY`).

```bash
npm run soap:client -- 1
```

**Jamstack** – `jamstack/build.mjs` fetches data from the API once and writes a static site to `jamstack/dist`; `jamstack/serve.mjs` serves it on another origin (port 4000), where a button calls the API directly (CORS).

```bash
npm run jamstack:build
npm run jamstack:serve       # http://localhost:4000
```

## Security (OWASP)

| Control | Implementation |
|---|---|
| Input validation | `src/lib/validation.js` runs on the server for every write |
| Authentication | scrypt hashes, random session tokens stored as SHA-256, HttpOnly + SameSite=Lax cookie, expiry, server-side logout |
| Authorization | `requireUser(roles)` and ownership checks in each route handler; admin-only pages |
| Injection | Parameterized queries only (`$1`, `$2`…), whitelisted columns for updates; DTDs rejected in SOAP |
| Information protection | Secrets in `.env` (never committed), password hashes never returned, members get minimal user data |
| Error handling | Central `handler()` returns clean JSON; internal errors are logged with a request id only |
| Browser/API | Origin check against CSRF, CORS only for the Jamstack origin, security headers, signed webhook |
| Dependencies | `npm audit --omit=dev`: 0 known vulnerabilities in the production dependencies (2 moderate ones in Storybook, a development tool, on December 27, 2026) |

## Assistant (AI-assisted interface)

The task form includes a **Suggest** button that proposes a priority with its reasons. It is a transparent rule-based prototype (`src/lib/ai-assistant.js`), not a machine-learning model. Limitations: it only understands English keywords, does not learn from past data, cannot judge real effort or context, and its output is only a suggestion that the user must confirm.

## Design system and Storybook

The reusable components live in `src/components/ui` (Button, ConfirmButton, Spinner, Badge, ErrorMessage, EmptyState, Field, Card, PageHeader, Pagination, Modal) and use the Tailwind tokens of `src/app/globals.css`. Storybook (`@storybook/nextjs-vite`) documents every component with its states (loading, disabled, error, empty) in light and dark mode.

```bash
npm run storybook         # http://localhost:6006
npm run build-storybook   # static catalogue in storybook-static/ (also run by CI)
```

- **Dark mode**: the theme button in the Storybook toolbar adds the `dark` class to `<html>`, the same mechanism the application uses. Stories ending in `Dark` open directly in dark mode.
- **Accessibility**: the *Accessibility* panel (axe) checks every story.
- **Interactions**: `ConfirmButton` stories include `play` functions that test the two-step delete (confirm and cancel).
- Stories sit next to the components (`src/components/ui/*.stories.js`); configuration is in `.storybook/`.

## Code quality, CI/CD and environments

**Lint** – ESLint 9 with the official Next.js rules (`eslint-config-next`, core web vitals: React, Hooks, accessibility and import rules), configured in `eslint.config.mjs`. The command fails on any error or warning:

```bash
npm run lint
```

**Environments**

| Environment | Branch | Where it runs | Docker Hub tag |
|---|---|---|---|
| Local | `feature/*`, `fix/*`, `ci/*`, `docs/*` | Each member's computer (`npm run dev` or Docker Compose) | `local` |
| QA | `qa` | AWS stack `taskflow-qa`: API Gateway → load balancer → Auto Scaling (EC2 + Docker) → RDS PostgreSQL | `qa` + commit |
| Production | `main` | AWS stack `taskflow-prod`, same architecture | `prod` + commit |

**CI** (`.github/workflows/ci.yml`) runs on every pull request into `qa` or `main`:

1. Commit messages (Conventional Commits, `npm run lint:commits`)
2. Lint (`npm run lint`)
3. Unit tests (`npm test`)
4. Known vulnerabilities (`npm audit --audit-level=high`)
5. Storybook build (`npm run build-storybook`)
6. Production build against a temporary PostgreSQL 16
7. API integration tests against the running application (`npm run test:api`)

**CD** (`.github/workflows/cd.yml`) runs after every merge into `qa` (QA) or `main` (production): it repeats the CI checks, builds the image and pushes it to Docker Hub with `scripts/docker-push.mjs`, refreshes the instances of the stack's Auto Scaling group and checks `/api/health` through API Gateway. It needs the repository secrets `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` (and `AWS_SESSION_TOKEN` for temporary credentials); the variables `DOCKER_IMAGE` and `AWS_REGION` are optional. Without GitHub Actions the same steps run by hand, as described in the deployment checklist.

**Checklists**

- [`docs/QA_CHECKLIST.md`](docs/QA_CHECKLIST.md) – run after every deployment to QA and signed before the pull request `qa` → `main`.
- [`docs/DEPLOYMENT_CHECKLIST.md`](docs/DEPLOYMENT_CHECKLIST.md) – completed for QA and for production on every release, including the manual fallback and the rollback.

The branch rules and the commit format are in [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Tests

```bash
npm test             # unit tests (validation, hashing, webhook signature, SOAP parser, assistant)
npm run test:api     # integration tests; the server must be running (npm start) with a seeded database
npm audit
```

## Project structure

```
TaskFlow/
├── compose.yaml            # PostgreSQL + application containers
├── Dockerfile              # Multi-stage production image
├── docker/                 # Container entrypoint (schema, seed, start)
├── server.mjs              # Custom Next.js server + WebSocket
├── db/                     # schema.sql and init (seed) script
├── .storybook/             # Storybook configuration (design system catalogue)
├── src/
│   ├── app/                # App Router pages and API route handlers
│   ├── components/         # Design system (ui/ + *.stories.js), shell, forms
│   ├── lib/                # db, sessions, validation, data access, GraphQL, SOAP, webhook
│   └── store/              # Zustand global store
├── grpc/                   # gRPC demo (proto, server, client)
├── soap/                   # SOAP client
├── jamstack/               # Jamstack module (build + static server)
├── scripts/                # Webhook sender, Docker Hub push
└── tests/                  # unit/ and api/ tests
```
