# Campus Escape API

Backend API for Campus Escape, a tournament game for the SorSU Bulan Campus library.

CS 313 Software Engineering 1, A.Y. 2026–2027.

- Developer: Gian Fortes Reyes (`gianreyes068-cyber`), BSCS 3-2
- Group and game concept: Team 6

This is my individual build of my group’s game concept. Every commit in this repository was made by me using Git on my own computer or in my own Codespace.

## Technology

| Layer | Technology |
|---|---|
| Runtime | Node.js 22 or newer |
| Web framework | Express 5 |
| Database | PostgreSQL |
| ORM and migrations | Sequelize 6 and sequelize-cli |
| Authentication | bcryptjs and JSON Web Tokens |
| Validation | express-validator |
| Tests | Jest and Supertest |

## Features

- Register and log in with a school ID and password.
- Protect account and game routes with bearer tokens and role checks.
- Create, list, read, update, and delete question sets.
- Paginate and sort question-set lists.
- Upload PNG or JPEG question-set covers, up to 1 MB each.
- Create sessions, look them up by join code, and change their status.
- Join or rejoin sessions and submit answers.
- Provide game information and finished-game results to the Library Game Hub.
- Serve uploaded cover images from the `/uploads` path.
- Prepare the API for deployment with a database URL, security headers, and a CORS allow-list.

## Setup on your computer

### Requirements

Install Node.js 22 or newer and PostgreSQL before setting up the project.

Clone the repository and install its packages:

```powershell
git clone https://github.com/gianreyes068-cyber/campus-escape-api.git
cd campus-escape-api
npm install
```

Copy `.env.example` to `.env`. In `.env`, enter your own local PostgreSQL settings and password. Keep `.env` private; do not commit it.

For a new local database, run:

```powershell
npm run db:create
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

Run `npm run db:create` only the first time you create that database. The API runs at:

```text
http://localhost:3001/api/v1
```

## Environment variables

| Variable | Local example | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | Selects the application environment. |
| `PORT` | `3001` | Port used by the local API. The hosting service supplies the deployment port. |
| `DB_HOST` | `127.0.0.1` | Local PostgreSQL host. |
| `DB_PORT` | `5432` | Local PostgreSQL port. |
| `DB_NAME` | `your_game_slug` | Local database name. Use your game slug with underscores. |
| `DB_USER` | `postgres` | Local PostgreSQL user. |
| `DB_PASSWORD` | Your own value | Local PostgreSQL password. Keep it private. |
| `HUB_API_KEY` | A local development value | Key checked in the `X-Hub-Key` header for the results endpoint. The Library supplies its deployment key. |
| `JWT_SECRET` | A private random value | Secret used to sign login tokens. Keep it private. |
| `JWT_EXPIRES_IN` | `1h` | Token lifetime. |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated browser origins allowed to call the API. |

In production, the database can be configured with `DATABASE_URL`. Do not commit database URLs, passwords, JWT secrets, or the real Hub API key.

## API

All API endpoints use this base path:

```text
http://localhost:3001/api/v1
```
Live API: https://campus-escape-gianr.onrender.com/api/v1



### Hub endpoints

| Method | Path | Purpose | Success status |
|---|---|---|---|
| `GET` | `/health` | Reports whether the API and database are available. | `200`; `503` if the database is unavailable |
| `GET` | `/game-info` | Returns the game’s information for the Hub. | `200` |
| `GET` | `/results` | Returns finished games and player results. Requires `X-Hub-Key`; accepts optional `?since=`. | `200`; `401` without a valid key; `400` for an invalid `since` value |

Example Hub header:

```text
X-Hub-Key: your-local-development-key
```

Use your local development key when testing locally. Never publish the real deployment key.

### Account endpoints

| Method | Path | Purpose | Success status |
|---|---|---|---|
| `POST` | `/auth/register` | Registers an account. Public registration assigns the `PLAYER` role. | `201` |
| `POST` | `/auth/login` | Checks the school ID and password and returns a bearer token. | `200` |
| `GET` | `/auth/me` | Returns the account for the supplied bearer token. | `200` |

Common account error statuses include `400` for invalid input, `401` for missing or invalid authentication, and `409` when a school ID or email is already registered. Unknown school IDs and wrong passwords receive the same login error response.

Send a token to protected endpoints like this:

```text
Authorization: Bearer your-login-token
```

### Question-set endpoints

These endpoints require an authenticated host account. Hosts can access their own question sets; another host cannot manage those sets.

| Method | Path | Purpose | Success status |
|---|---|---|---|
| `GET` | `/question-sets` | Lists question sets with pagination and sorting. | `200` |
| `POST` | `/question-sets` | Creates a question set. | `201` |
| `GET` | `/question-sets/:id` | Reads one question set. | `200` |
| `PATCH` | `/question-sets/:id` | Updates a question set. | `200` |
| `DELETE` | `/question-sets/:id` | Deletes a question set when it is not in use by a session. | `204` |
| `POST` | `/question-sets/:id/cover` | Uploads a PNG or JPEG cover using the multipart field `cover`. | `200` |

The list endpoint returns `data` and pagination details in `meta`. It supports `page`, `limit`, `sort`, and `order` query parameters. Invalid query values return `400`.

Common question-set error statuses are `400` for invalid input, `401` when authentication is missing or invalid, `403` when the account is not allowed to manage the set, and `404` when the set does not exist. Deleting a set that is used by a session returns `409`. A cover upload larger than 1 MB returns `413`.

Example paginated request:

```text
GET /api/v1/question-sets?page=1&limit=10&sort=title&order=asc
```

### Session and gameplay endpoints

| Method | Path | Purpose | Success status |
|---|---|---|---|
| `POST` | `/sessions` | Creates a session for a question set. Requires a host account. | `201` |
| `GET` | `/sessions/:code` | Reads a session by its join code. | `200` |
| `PATCH` | `/sessions/:code` | Changes the session status. Requires its host. | `200` |
| `POST` | `/sessions/:code/players` | Joins or rejoins a session with a nickname. | `201` for a new join; `200` for a rejoin |
| `POST` | `/sessions/:code/answers` | Submits an answer for the authenticated player. | `201` |

Common session and gameplay error statuses include `400` for invalid input, `401` for missing or invalid authentication on protected actions, `403` when the account is not allowed to perform the action, `404` when the session or requested resource does not exist, and `409` when the request conflicts with the session’s current state.

## Database tables

The database includes:

`users`, `question_sets`, `questions`, `question_choices`, `sessions`, `session_players`, `answers`, and `reward_claims`.

## Database commands

| Command | Purpose |
|---|---|
| `npm run db:create` | Creates the configured database. |
| `npm run db:migrate` | Applies pending migrations. |
| `npm run db:migrate:status` | Shows migration status. |
| `npm run db:migrate:undo` | Undoes the most recent migration. |
| `npm run db:seed` | Loads the seed data. |
| `npm run db:seed:undo` | Removes the seed data. |
| `npm run db:check` | Checks database table row counts. |
| `npm run db:reset` | Rebuilds and reseeds the configured database. |
| `npm run check` | Runs the course’s automated project check. |

**Caution:** `npm run db:reset` and `npm run check` rebuild the database selected by the current configuration. Use a disposable database and back up any local data you want to keep.

## Testing

The project uses Jest and Supertest. Jest uses a separate test database named `<DB_NAME>_test`. For example, if `DB_NAME` is `campus_escape`, the test database is `campus_escape_test`.

Jest’s setup rebuilds the test database from the migrations and seed data before running tests. It does not use the normal development database.

Run the tests:

```powershell
npm test
```

Run the tests with line-coverage reporting:

```powershell
npm run test:coverage
```

Latest recorded run: 29 tests passed across 7 suites. Coverage: 66.56% lines, 65.43% statements, 41.66% branches, and 45.83% functions. Results can change
when tests or application code change.

### Postman collection

The Postman collection is located at:

```text
postman/Campus Escape API - Week 11.postman_collection.json
```

It contains requests for authentication, question sets, pagination, cover uploads, sessions, gameplay, and results. Send requests individually or run the collection with Postman’s Collection Runner.

To prepare the local database before a fresh collection run:

```powershell
npm run db:reset
npm run dev
```

`npm run db:reset` deletes and recreates the configured database before loading seed data. Do not run it against a database containing data you need to keep.

## Deployment preparation

The repository includes a Render Blueprint in `render.yaml`. The deployment configuration uses a PostgreSQL connection URL, runs migrations, creates the configured administrator account, and then starts the API.

Deployment settings such as `DATABASE_URL`, `JWT_SECRET`, `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and `ADMIN_PASSWORD` belong in the hosting provider’s environment settings. Keep passwords and secret values out of this README and out of Git.

The project has been rehearsed locally using a production-style database configuration. This README does not claim that the API has been deployed to a public hosting service.

## Project structure

The API separates responsibilities into these layers:

- **Routes** map HTTP methods and paths.
- **Validators** check incoming request data.
- **Controllers** handle HTTP requests and responses.
- **Services** implement application and business rules.
- **Repositories** isolate database queries.
- **Models and migrations** describe and create database tables.

Business rules belong in services, database access belongs in repositories, and request validation uses `express-validator`.

## Error response format

Errors use this JSON shape:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message"
  }
}
```