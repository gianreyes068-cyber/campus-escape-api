# Technical specification: Campus Escape API

Version 1.0.0, SE1 build. Developer: Gian Fortes Reyes (`gianreyes068-cyber`), BSCS 3-2. Group: Team 6.

## 1. Purpose and scope

Campus Escape is a tournament game for the SorSU Bulan Campus library. Hosts prepare question sets and create sessions. Players join with a session code, answer timed questions, earn points, and view the leaderboard. The Library Game Hub reads the game's information and finished-game results.

SE1 delivers the backend API, database, authentication, gameplay rules, and deployment. SE2 will add the player and host frontend.

## 2. Architecture

![Architecture](diagrams/architecture.png)

A request passes through Express security headers, CORS, logging, JSON parsing, and the API router. The router selects the endpoint. Authentication and role middleware protect private routes; validators check request data; controllers translate between HTTP and services; services apply game rules and persistence logic; Sequelize models and repositories work with PostgreSQL. Unknown routes and errors go to the final error middleware.

| Layer | Folder | Responsibility | Never |
|---|---|---|---|
| Routes | `src/routes` | Connect URL and method to middleware and controllers. | Contain SQL or gameplay rules. |
| Validators | `src/validators` | Check and normalize request fields. | Update database records. |
| Controllers | `src/controllers` | Read validated input, call services, and choose HTTP responses. | Implement gameplay rules or return database models directly. |
| Services | `src/services` | Apply ownership, session, answer, scoring, and result rules. | Format Express responses. |
| Repositories | `src/repositories` | Provide reusable database queries and persistence operations. | Decide HTTP status codes. |
| Models | `src/models` | Map Sequelize models to database tables and columns. | Handle requests or authentication. |

The timed gameplay flow uses parameterized SQL inside a Sequelize transaction so the session and player rows can be locked while the server checks the active question, measures elapsed time, records the answer, and updates the score.

## 3. Data

The database has eight tables: `users`, `question_sets`, `questions`, `question_choices`, `sessions`, `session_players`, `answers`, and `reward_claims`. See the [data dictionary](data-dictionary.md) for each table's columns, types, keys, and purpose.

![ERD](diagrams/erd.png)

PostgreSQL enforces primary keys, foreign keys, unique values, and check constraints. Examples include unique school IDs and email addresses, one account seat per session, a unique nickname per session, valid session states, nonnegative scores, and valid game stages. Foreign keys prevent orphaned records and define when related records are restricted, cascaded, or set to null.

`src/errors/constraint-map.js` turns selected database conflicts into client-facing responses. For example, a duplicate school ID becomes `SCHOOL_ID_TAKEN`, a duplicate email becomes `EMAIL_TAKEN`, a question set used by a session becomes `QUESTION_SET_IN_USE`, and a duplicate session nickname becomes `NICKNAME_TAKEN`.

## 4. Security

| Concern | Decision |
|---|---|
| Passwords | Hash passwords with bcrypt before storage. Never return the hash in API responses. |
| Login and tokens | Login returns a signed JWT. Protected requests send it as `Authorization: Bearer <token>`. The signing secret and token lifetime are environment settings. |
| Roles | Role middleware limits host and administrator operations. Public registration always creates a PLAYER account; the client cannot choose its own role. |
| Input | `express-validator` checks request fields. Cover uploads accept one PNG or JPEG image up to 1 MB and use a server-generated filename. |
| The game's trust boundary | The server checks question ownership, active question, correct answer, elapsed time, score, and completion. The client cannot submit its own score or answer timing. |
| Browsers (CORS) | The API allows browser origins listed in `CORS_ORIGINS`. Helmet adds common security headers. |
| The Hub | `GET /results` requires the `X-Hub-Key` header. Secret values are configured in the hosting environment and are not committed to Git. |

## 5. Quality

The latest recorded Jest run passed 32 tests across 8 suites. Coverage was 68.61% for lines, 67.53% for statements, 41.66% for branches, and 46.66% for functions.

The Postman collection contains 49 requests. The Week 15 automatic check passed 51 checks with 0 failures, including the collection and live API checks.

## 6. Deployment

The Render Blueprint in `render.yaml` defines a Node web service and a PostgreSQL database in the Singapore region. The service builds with `npm ci` and starts with `npm run start:render`. That command runs migrations, creates the first administrator if needed, and starts the API.

Live API: https://campus-escape-gianr.onrender.com/api/v1

The configured Render Free web service spins down after 15 minutes without traffic; its next request can take about a minute to start. Its local filesystem is temporary, so uploaded cover images may be lost after a restart, redeploy, or spin-down. The Free PostgreSQL database has a 1 GB limit and expires 30 days after creation. See [Render's Free plan limits](https://render.com/docs/free). These limits make the deployment suitable for coursework and demonstrations, but not durable production storage.

## 7. Decisions and their reasons

| Decision | Reason | Alternative not taken |
|---|---|---|
| The server measures question time and calculates points. | A player cannot change the submitted time or score from their device. | Accepting a client-provided score or elapsed time. |
| Registration assigns the PLAYER role on the server. | A new account cannot grant itself host or administrator privileges. | Trusting a role value sent in the registration request. |
| Cover images are limited to PNG/JPEG files up to 1 MB and get server-generated names. | This limits accepted upload types, size, and client-controlled filenames. | Accepting arbitrary files and filenames. The tradeoff is that images must be resized when they exceed 1 MB, and Render's Free filesystem is temporary. |