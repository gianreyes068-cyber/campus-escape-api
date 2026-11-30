# API reference: Campus Escape API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. "Login" means the header `Authorization: Bearer <token>`.

## Hub Contract

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Check API and database health | nothing | 200, 503 |
| GET | `/game-info` | Get the Campus Escape game information | nothing | 200 |
| GET | `/results` | List finished games and their results | X-Hub-Key | 200, 400, 401 |

## Documentation

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/openapi.json` | Get the OpenAPI specification as JSON | nothing | 200 |
| GET | `/docs/` | Open the interactive Swagger UI | nothing | 200 |

## Accounts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Register a PLAYER account | nothing | 201, 400, 409 |
| POST | `/auth/login` | Log in with a school ID and password | nothing | 200, 400, 401 |
| GET | `/auth/me` | Get the account represented by the bearer token | login | 200, 401 |
| GET | `/users` | List all accounts (admin only) | login | 200, 401, 403 |
| PATCH | `/users/{id}/role` | Change another account's role (admin only) | login | 200, 400, 401, 403, 404, 409 |

## Question Sets

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets` | List this host's question sets | login | 200, 400, 401, 403 |
| POST | `/question-sets` | Create a question set | login | 201, 400, 401, 403 |
| GET | `/question-sets/{id}` | Read one question set owned by this host | login | 200, 400, 401, 403, 404 |
| PATCH | `/question-sets/{id}` | Update a question set owned by this host | login | 200, 400, 401, 403, 404 |
| DELETE | `/question-sets/{id}` | Delete a question set owned by this host | login | 204, 400, 401, 403, 404, 409 |
| POST | `/question-sets/{id}/questions` | Add a question and its answer choices to a question set | login | 201, 400, 401, 403, 404 |
| POST | `/question-sets/{id}/cover` | Upload a PNG or JPEG cover image | login | 200, 400, 401, 403, 404, 413 |

## Sessions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Create a session for a question set | login | 201, 400, 401, 403, 404 |
| GET | `/sessions/{code}` | Read a session by its join code | nothing | 200, 400, 404 |
| PATCH | `/sessions/{code}` | Change a session's status | login | 200, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/leaderboard` | Read the ranked players in a session | login | 200, 400, 401, 404 |
| GET | `/sessions/{code}/current-question` | Get the signed-in player's current question | login | 200, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/answers` | Submit an answer for the active question | login | 201, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/players` | Join or rejoin a session | login | 200, 201, 400, 401, 404, 409 |

