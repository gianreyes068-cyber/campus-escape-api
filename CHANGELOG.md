# Changelog

Notable project changes, with the newest work first.

## Unreleased — Weeks 15–16: API documentation and portfolio

- Added the OpenAPI 3 specification and interactive Swagger UI.
- Added scripts that generate the data dictionary and API reference from the project.
- Documented the API, database, deployment, user workflows, and handoff notes.
- Updated the README with the live API address, test results, and project setup information.

## Week 14: Automated tests and deployment preparation

- Added Jest and Supertest tests for authentication, question sets, session-player behavior, scoring, and API behavior.
- Added test and coverage commands.
- Prepared the PostgreSQL and environment configuration for Render.
- Added startup handling for the first administrator account.

## Week 13: Question bank and gameplay

- Added question-set list pagination and sorting.
- Added question-set cover-image uploads and cover URL storage.
- Added the player answer flow, timed scoring, progress tracking, and leaderboard behavior.
- Updated the Postman collection to exercise the gameplay flow.

## Week 12: Accounts, passwords, and tokens

- Added account registration, login, and the authenticated account endpoint.
- Added password hashing and JWT bearer-token authentication.
- Ensured public registration creates PLAYER accounts and does not expose password hashes.
- Updated protected Postman requests to use bearer tokens.

## Weeks 10–11: Project foundation

- Built the Campus Escape API using Express, Sequelize, and PostgreSQL.
- Added database migrations, seed data, health and game-information endpoints, and the Library Game Hub results endpoint.
- Added question-set and session APIs with request validation and consistent error responses.