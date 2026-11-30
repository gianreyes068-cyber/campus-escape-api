# SE2 Handoff — Campus Escape Frontend

This document gives the next developer the information needed to connect a frontend to the Campus Escape API.

## Connection

| Item | Value |
|---|---|
| Production API base URL | `https://campus-escape-gianr.onrender.com/api/v1` |
| Local API base URL | `http://localhost:3001/api/v1` |
| API contract | Hub Contract v1.3 |
| Interactive documentation | `https://campus-escape-gianr.onrender.com/api/v1/docs/` |
| OpenAPI document | `https://campus-escape-gianr.onrender.com/api/v1/openapi.json` |
| CORS | Set `CORS_ORIGINS` to the exact frontend origin, such as `http://localhost:5173` during local development. Add the deployed frontend’s origin in Render when it is known. |
| Authentication | Register or log in through the API. Send the returned token as `Authorization: Bearer <token>` on protected requests. If a request returns `401`, log in again and retry with a fresh token. |
| First request | The free Render service may be asleep. Its first request can take about a minute while it starts. The health check is `GET /health`. |

The API allows requests without an `Origin` header, which includes Postman and server-to-server calls. Browser frontends must use an origin listed in `CORS_ORIGINS`.

## Suggested frontend screens and endpoints

| Screen or flow | Endpoints |
|---|---|
| Register and log in | `POST /auth/register`, `POST /auth/login` |
| Account profile | `GET /auth/me` |
| Host question-set dashboard | `GET /question-sets`, `POST /question-sets`, `GET /question-sets/{id}`, `PATCH /question-sets/{id}`, `DELETE /question-sets/{id}` |
| Upload a question-set cover | `POST /question-sets/{id}/cover` |
| Host creates and starts a session | `POST /sessions`, then `PATCH /sessions/{code}` |
| Player joins or rejoins | `POST /sessions/{code}/players` |
| Session lobby or status | `GET /sessions/{code}` |
| Player gameplay | `GET /sessions/{code}/current-question`, then `POST /sessions/{code}/answers` |
| Session leaderboard | `GET /sessions/{code}/leaderboard` |
| Library Game Hub results | `GET /results` with the `X-Hub-Key` header; optionally add `?since=<ISO date-time>` |
| API availability and game information | `GET /health`, `GET /game-info` |

Use the interactive documentation for request fields, response examples, and error formats. All paths in the table are relative to the API base URL.

## Known limits and the SE2 backlog

1. **Question content management:** The API can manage question sets, but it does not currently provide endpoints to create or edit individual questions and choices. The database must already contain the question content. Add and document question-management endpoints if the frontend needs hosts to author questions.
2. **Uploaded cover persistence:** Cover images are stored in the web service’s local uploads folder. Render’s free service uses an ephemeral filesystem, so uploaded files may disappear after a restart or redeploy. Use persistent object storage before relying on uploaded covers in production.
3. **Frontend and CORS configuration:** The frontend origin must be added exactly to `CORS_ORIGINS` in the Render service settings. Update that setting when the frontend is deployed to a new domain.
4. **Administrator management:** The first administrator is created from the `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` environment settings. ADMIN accounts can list accounts with `GET /users` and change another account's role with `PATCH /users/:id/role`. An administrator cannot change their own role. Add audit logging or finer-grained role rules if SE2 needs a stronger account-management workflow.

## Important response behavior

- Errors use `{ "error": { "code": "...", "message": "..." } }`.
- Registration returns **201 Created**. Login and profile requests return **200 OK** when successful.
- Joining a session returns **201 Created** for a new seat and **200 OK** when the same account rejoins.
- A completed player reaches the `gate` stage after answering all questions. A player who does not reach the gate before the session ends is not counted as completed.
- A successful question-set deletion returns **204 No Content** with no response body.
