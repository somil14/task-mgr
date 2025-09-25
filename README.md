# Task Manager – Full-Stack App (NestJS + Nx + MongoDB + Docker)

A modular **Task Management System** built as part of an assignment for DMACQ.
Implements **authentication, user management, tasks, analytics, and API gateway** with clean separation of concerns using Nx monorepo structure.

---

## 🚀 Features

- **Auth Module** – JWT-based login & registration.
- **Users Module** – register, login, duplicate email validation, password hashing with bcrypt.
- **Tasks Module** – create, update, complete tasks (with `completedAt` timestamp).
- **Analytics Module** – status counts, per-user aggregation, average completion time.
- **Data-Access Layer** – shared Mongo schemas (Users, Tasks).
- **Models & Utils** – common types, enums, and helpers.
- **API & E2E** – NestJS API gateway + e2e test harness.
- **Testing** – Jest with either `mongodb-memory-server` or local Docker Mongo (`TEST_MONGO_URI` fallback).
- **Dockerized MongoDB** for local development.

---

## 📂 Project Structure

```
task-mgr/
├── apps/
│   ├── api/               # Main NestJS API app
│   └── api-e2e/           # End-to-end tests
├── libs/
│   ├── auth/              # Auth module (JWT, guards)
│   ├── users/             # UsersService & User model
│   ├── tasks/             # TasksService & Task model
│   ├── analytics/         # AnalyticsService (aggregations)
│   ├── data-access/       # Database connection utilities
│   ├── models/            # Shared schemas (User, Task) + enums
│   └── utils/             # Helpers (bcrypt, constants, etc.)
├── docker-compose.yml     # For local Mongo
├── nx.json / workspace.json
├── package.json / pnpm-lock.yaml
└── README.md
```

---

## 🛠️ Major Files Explained

### `libs/models/src/schemas/user.schema.ts`
- Defines **User** schema with:
  - `email` (unique, required)
  - `passwordHash`
  - `roles` (defaults to `USER`)

### `libs/models/src/schemas/task.schema.ts`
- Defines **Task** schema with:
  - `title`
  - `ownerId`
  - `status` (TODO, IN_PROGRESS, DONE)
  - `completedAt` (timestamp when marked DONE)

### `libs/users/src/lib/users.service.ts`
- Handles **register, validate, login** logic.
- Prevents duplicate emails.
- Hashes passwords using bcrypt.
- Returns signed JWT on login.

### `libs/tasks/src/lib/tasks.service.ts`
- CRUD for tasks.
- Sets `completedAt` when status becomes `DONE`.
- Validates ownership before update.

### `libs/analytics/src/lib/analytics.service.ts`
- Aggregates:
  - Task counts by status.
  - Per-user task counts.
  - Average completion time.

### `apps/api/src/main.ts`
- Bootstraps the NestJS application.
- Imports all feature modules.

### `apps/api-e2e/src/...`
- Jest e2e tests for full request/response flow.

---

## ⚙️ Installation

### 1. Clone & Install
```bash
git clone https://github.com/<your-username>/task-mgr.git
cd task-mgr
pnpm install
```

### 2. Docker (MongoDB)
Install Docker if not already installed ([get Docker](https://docs.docker.com/get-docker/)).

Start MongoDB container:

```bash
docker run -d \
  --name task-mgr-mongo \
  -p 27017:27017 \
  mongo:6
```

Verify it’s running:
```bash
docker ps | grep task-mgr-mongo
```

### 3. Environment Variables
Create a `.env` file in the root:

```env
JWT_SECRET=supersecret
BCRYPT_SALT_ROUNDS=10
MONGO_URI=mongodb://127.0.0.1:27017/taskmgr
TEST_MONGO_URI=mongodb://127.0.0.1:27017
```

### 4. Run Lint & Tests
```bash
pnpm nx run-many --target=lint --all
pnpm nx run-many --target=test --all -- --coverage
```

### 5. Run the API
```bash
pnpm nx serve api
```

Visit [http://localhost:3000](http://localhost:3000).

---

## 🧪 Testing

- Unit & integration tests are in each `libs/*/src/lib/*.spec.ts`.
- `mongodb-memory-server` is used by default, with fallback to Docker Mongo (`TEST_MONGO_URI`).
- To run only one test target:

```bash
pnpm nx run users:test
```

---

## 📦 Docker Compose (optional)

If you want Mongo + API together, create a `docker-compose.yml` like:

```yaml
version: '3.8'
services:
  mongo:
    image: mongo:6
    ports:
      - "27017:27017"
    restart: always
  api:
    build: .
    command: pnpm nx serve api
    ports:
      - "3000:3000"
    environment:
      - MONGO_URI=mongodb://mongo:27017/taskmgr
      - JWT_SECRET=supersecret
      - BCRYPT_SALT_ROUNDS=10
    depends_on:
      - mongo
```

Run with:
```bash
docker-compose up --build
```

---

## 🔑 Credentials

When you register a user via API, the password is hashed. Use `/login` endpoint with same credentials to obtain a JWT token.

---

## 📜 License

MIT – feel free to fork and explore.
