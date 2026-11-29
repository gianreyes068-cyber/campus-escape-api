# Development journey: campus_escape API

Student: Gian Fortes Reyes · Section: 3-2 · Group: 6

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: Nov 20, 2026 · Time spent: 2 hours and 15 minutes
- Goal: Add secure account registration and login using password hashes and JWT bearer tokens.
- What I built: Added POST /api/v1/auth/register, POST /api/v1/auth/login, and GET /api/v1/auth/me. Added authentication validation, service, controller, and routes; connected password hashing and JWT helpers; hid password hashes from account responses; updated demo seed credentials and the Postman collection to use bearer tokens.
- Evidence: https://github.com/gianreyes068-cyber/campus-escape-api/pull/4 · 9f5c251 (M1 implementation) · c5b3107 (kit setup)
- Problem I hit: The Week 11 Postman collection still sent X-Demo-User, and session requests used a fixed local URL and question-set ID. After Week 12 authentication was added, requests failed or ran in the wrong order.
- How I solved it: Updated protected requests to log in and use bearer tokens, used {{baseUrl}} and the question-set ID created earlier in the collection, then moved the delete request after the session requests. The Week 12 automatic check finished with 38 passed and 0 failed.
- Decision I made and why: Public registration always assigns the PLAYER role and ignores any role sent by the client, preventing new users from granting themselves higher privileges. The cost is that role changes need a separate controlled flow.
- Changes to my design set: No ERD change was needed because the Week 11 users migration already contained password_hash. The OpenAPI contract documents the register, login, and me endpoints.
- What I would explain to a classmate: A JWT is signed, not encrypted, so its payload can be read. Passwords and secret values should never go in the token.

## M2 · The question bank
- Dates worked: Nov 20–21, 2026 · Time spent: 2 hours and 55 minutes
- Goal: Add question-set pagination, cover-image uploads, and the initial answer flow for a game.
- What I built: Added pagination and sorting for question-set lists; added a nullable `cover_url` column and protected PNG/JPEG cover uploads; served uploaded covers; added the initial answer-submission endpoint to record answers, scores, and player progress; updated the Postman collection to finish a game.
- Evidence: https://github.com/gianreyes068-cyber/campus-escape-api/pull/5 · 41209b5
- Problem I hit: The first Week 13 check found request-order and URL issues, and the collection did not finish a game with a completed player.
- How I solved it: Ordered the login and question-set setup requests before the session flow, made the cover URL use the check’s base URL, and added answer submission and session-ending requests. The final Week 13 check reported 39 passed and 0 failed.
- Decision I made and why: Cover uploads accept PNG or JPEG files up to 1 MB and use server-generated names. This limits file type and size risks, though larger images must be resized.
- Changes to my design set: Added a nullable `cover_url` field to `question_sets` and documented the paginated response and `POST /api/v1/sessions/{code}/answers` endpoint.
- What I would explain to a classmate: Pagination sends a small page of results plus metadata, so a client can request the next page without loading every question set at once.

## M3 · Gameplay
- Dates worked: Nov 29, 2026 · Time spent: 1 hour and 37 minutes
- Goal: Add sequential timed gameplay, server-side scoring, and a live leaderboard.
- What I built: Added current-question tracking and a server timestamp for each player. Added `GET /api/v1/sessions/:code/current-question` (`200`), updated answer submission to enforce the active question and calculate points using server time (`201`), and added `GET /api/v1/sessions/:code/leaderboard` (`200`). Updated the Postman flow to get a question, answer it, then read the leaderboard.
- Evidence: Week 14 automatic check: 45 passed, 0 failed; Jest: 29 tests across 7 suites; line coverage: 66.56%; [PR #8](https://github.com/gianreyes068-cyber/campus-escape-api/pull/8) · commit `91356d7`.
- Problem I hit: Answer submission awarded a fixed score and did not track which question was active or when its timer started.
- How I solved it: Stored each player’s active question and server start time, calculated elapsed time on the server, and tested the scoring boundaries and leaderboard ranking.
- Decision I made and why: Correct answers can earn up to 100 points per difficulty level, reduced linearly as the question time limit runs out. Wrong answers and answers at or after the limit earn 0. The tradeoff is that faster answers earn more points.
- Changes to my design set: Added nullable `current_question_id` and `question_started_at` fields to `session_players`; documented the current-question and leaderboard endpoints.
- What I would explain to a classmate: The server should measure answer time itself so a player cannot change the time value sent from their device.


## M4 · Automated tests and server preparation
- Dates worked: Nov 29, 2026 · Time spent: 2 hours and 6 minutes
- Goal: Add automated tests and prepare the API to run with deployment settings.
- What I built: Added Jest and Supertest tests for authentication, question-set behavior, session-player behavior, and API/CORS responses. Added test commands and coverage reporting. Prepared the server and database configuration for deployment, including a local production-style startup rehearsal.
- Evidence: Week 14 automatic check passed with 0 failures; `npm test` passed 18 tests; line coverage was 63.11%; [deployment-prep PR #6](https://github.com/gianreyes068-cyber/campus-escape-api/pull/6) (`223707e`) · [tests PR #7](https://github.com/gianreyes068-cyber/campus-escape-api/pull/7) (`3ebd826`).
- Problem I hit: I wasn’t sure why the disposable check database name ended with `_test`.
- How I solved it: I checked the environment configuration and confirmed it adds `_test` in the test environment, keeping test data separate from my normal development database.
- Decision I made and why: I keep automated tests on a separate test database so test setup does not erase my normal development data. The tradeoff is that the test database must be created locally.
- Changes to my design set: Added test and deployment-preparation notes; the existing database tables and API design remain documented in their current sections.
- What I would explain to a classmate: Supertest lets me make HTTP requests to the Express app from a test, while Jest checks whether the responses and service behavior match what I expect.


## M5 · API documentation and deployment
- Dates worked: Nov 29, 2026 · Time spent: 1 hour and 20 minutes
- Goal: Document the Campus Escape API and deploy a live version for the Library Game Hub.
- What I built: Added the OpenAPI JSON endpoint and Swagger UI. Documented 21 API operations, including their summaries, responses, and authentication. Deployed the API and database to Render, added the live API URL to the README, and confirmed the live health, game-info, OpenAPI, and Swagger UI endpoints work.
- Evidence: Week 15 automatic check: 51 passed, 0 failed; docs API tests: 3 passed; full Jest suite: 32 tests passed; live API: https://campus-escape-gianr.onrender.com/api/v1 · PR #9 · implementation commit 8eb7451.
- Problem I hit: The starter OpenAPI document described only 6 operations and still contained placeholder game information.
- How I solved it: Mounted the docs routes, renamed the docs test so Jest discovers it, replaced the starter spec with the Campus Escape API operations, then deployed and checked the live endpoints.
- Decision I made and why: I used OpenAPI as the machine-readable API contract and Swagger UI as its interactive view. This makes endpoints easier to inspect, while protected routes still require authentication.
- Changes to my design set: No database or ERD changes. Added the API operations, request details, authentication, and response statuses to the OpenAPI documentation.
- What I would explain to a classmate: OpenAPI describes an API in a format tools can read; Swagger UI presents that description as a page where developers can explore the endpoints.

## M6 · The SE1 portfolio and the release
- Dates worked: Nov 29, 2026 · Time spent: 2 hours and 36 minutes
- Goal: Complete the project portfolio and make the API easier to understand and hand off.
- What I built: Generated a data dictionary for all 8 database tables and an API reference for 21 operations. Completed the technical specification, user guide, SE2 handoff, changelog, README updates, and six project diagrams.
- Evidence: Week 16 automatic check: 55 passed, 0 failed; [PR #10](https://github.com/gianreyes068-cyber/campus-escape-api/pull/10) · commit `5fb119c`.
- Problem I hit: Some diagram exports had extra filename suffixes, so they did not match the filenames required by the project check.
- How I solved it: Added copies with the required names while keeping the original exports. The Week 16 automatic check then passed.
- Decision I made and why: I documented the current limits, including that the API has no endpoints for authoring individual questions and Render’s free filesystem is temporary. This keeps the handoff accurate; the tradeoff is that those features remain future work.
- Changes to my design set: Added six diagrams and generated documents for the database structure and API operations.
- What I would explain to a classmate: An ERD shows how database tables relate through keys, while an architecture diagram shows how the application components work together.

## M7 · The Test Report
