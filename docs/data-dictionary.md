# Data dictionary

Generated from the development database on 2026-11-29. The descriptions explain how Campus Escape uses each table and column.

### `answers`

Stores the choice each player submitted for a question, whether it was correct, and when it was submitted.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answer_id` | integer | no | auto number | ; PK | Unique ID for this submitted answer. |
| `player_id` | integer | no |  | ; FK REFERENCES session_players(player_id) ON UPDATE CASCADE ON DELETE CASCADE | The session seat belonging to the player who answered. |
| `question_id` | integer | no |  | ; FK REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE RESTRICT; FK FOREIGN KEY (question_id, choice_index) REFERENCES question_choices(question_id, choice_index) ON UPDATE CASCADE ON DELETE RESTRICT | The question that was answered. |
| `choice_index` | smallint | no |  | ; FK FOREIGN KEY (question_id, choice_index) REFERENCES question_choices(question_id, choice_index) ON UPDATE CASCADE ON DELETE RESTRICT | The selected option's index for that question. |
| `is_correct` | boolean | no |  |  | Whether the selected option was correct. |
| `answered_at` | timestamp with time zone | no | `now()` |  | Date and time when the answer was recorded. |

### `question_choices`

Stores the selectable answer options belonging to each question.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no |  | FK REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE CASCADE; ; PK | The question this option belongs to. |
| `choice_index` | smallint | no |  | CHECK (ck_question_choices_choice_index_nonnegative); ; PK | The option's nonnegative index within its question. |
| `choice_text` | text | no |  |  | Text displayed for this option. |

### `question_sets`

Stores question collections created and owned by a host.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_set_id` | integer | no | auto number | ; PK | Unique ID for the question set. |
| `user_id` | integer | no |  | ; FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT | The host account that owns this set. |
| `title` | character varying(80) | no |  | ; CHECK (ck_question_sets_title_length) | Title shown for the question set. |
| `description` | text | yes |  |  | Optional explanation of the set. |
| `subject` | character varying(80) | no |  |  | Subject covered by the questions. |
| `grade_level` | character varying(40) | no |  |  | Intended grade or learner level. |
| `created_at` | timestamp with time zone | no | `now()` |  | Date and time when the set was created. |
| `cover_url` | character varying(255) | yes |  |  | Optional URL path for the uploaded cover image. |

### `questions`

Stores the question text, answer key, difficulty, and timer settings for each question set.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | ; PK | Unique ID for the question. |
| `question_set_id` | integer | no |  | ; FK REFERENCES question_sets(question_set_id) ON UPDATE CASCADE ON DELETE CASCADE | The question set this question belongs to. |
| `question_text` | text | no |  |  | Text presented to the player. |
| `question_type` | character varying(24) | no |  | ; CHECK (ck_questions_question_type) | The question format, constrained to the supported types. |
| `difficulty_level` | smallint | no |  | ; CHECK (ck_questions_difficulty_level) | Difficulty value used by the scoring rule. |
| `time_limit_sec` | smallint | no | `20` | ; CHECK (ck_questions_time_limit_sec) | Time allowed to answer, in seconds. |
| `correct_index` | smallint | no |  | ; CHECK (ck_questions_correct_index_nonnegative) | Zero-based index of the correct choice. |

### `reward_claims`

Records a reward selected by a player at a game stage, including any points awarded.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `reward_claim_id` | integer | no | auto number | ; PK | Unique ID for the reward claim. |
| `player_id` | integer | no |  | ; FK REFERENCES session_players(player_id) ON UPDATE CASCADE ON DELETE CASCADE | The player who made the claim. |
| `target_player_id` | integer | yes |  | FK REFERENCES session_players(player_id) ON UPDATE CASCADE ON DELETE SET NULL | Optional player targeted by the claim; cleared if that player's seat is deleted. |
| `stage` | character varying(24) | no |  | ; CHECK (ck_reward_claims_stage) | Game stage where the reward was claimed. |
| `box_index` | smallint | no |  |  | Index of the reward box selected. |
| `points_awarded` | integer | no | `0` | ; CHECK (ck_reward_claims_points_awarded_nonnegative) | Nonnegative points granted by the claim. |
| `claimed_at` | timestamp with time zone | no | `now()` |  | Date and time when the claim was recorded. |

### `session_players`

Stores each account's seat in a session, its nickname, score, progress, and active-question timing.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `player_id` | integer | no | auto number | ; PK | Unique ID for the player's seat. |
| `session_id` | integer | no |  | ; FK REFERENCES sessions(session_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_session_players_session_user); UNIQUE (uq_session_players_nickname) | The session this seat belongs to; nicknames are unique within the session. |
| `user_id` | integer | no |  | ; FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT; UNIQUE (uq_session_players_session_user) | The account in this seat; an account can have only one seat per session. |
| `nickname` | character varying(20) | no |  | ; UNIQUE (uq_session_players_nickname); CHECK (ck_session_players_nickname_length) | Name shown for the player in this session. |
| `score` | integer | no | `0` | ; CHECK (ck_session_players_score_nonnegative) | Points accumulated by the player. |
| `current_stage` | character varying(24) | no | `'campus'` | ; CHECK (ck_session_players_current_stage) | Player's current game stage. |
| `time_penalty_sec` | integer | no | `0` | ; CHECK (ck_session_players_time_penalty_nonnegative) | Nonnegative time penalty recorded for the player, in seconds. |
| `token_expires_at` | timestamp with time zone | yes |  |  | Optional expiry time for the player's in-game token. |
| `current_question_id` | integer | yes |  | FK REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE SET NULL | The question currently active for this player, if any. |
| `question_started_at` | timestamp with time zone | yes |  |  | Server timestamp used to measure time spent on the active question. |

### `sessions`

Stores a hosted play session, its question set, join code, status, and timing.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | integer | no | auto number | ; PK | Unique ID for the session. |
| `question_set_id` | integer | no |  | ; FK REFERENCES question_sets(question_set_id) ON UPDATE CASCADE ON DELETE RESTRICT | Question set used by this session. |
| `join_code` | character varying(6) | no |  | ; UNIQUE (sessions_join_code_key); CHECK (ck_sessions_join_code_format) | Six-digit code players use to find the session. |
| `status` | character varying(16) | no | `'waiting'` | ; CHECK (ck_sessions_status) | Session state, such as waiting, playing, or ended. |
| `duration_sec` | integer | no | `360` |  | Planned session duration, in seconds. |
| `started_at` | timestamp with time zone | yes |  |  | Date and time the host started the session. |
| `ended_at` | timestamp with time zone | yes |  |  | Date and time the host ended the session. |

### `users`

Stores account identity, login credentials, assigned role, and account creation time.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | ; PK | Unique ID for the account. |
| `email` | character varying(254) | no |  | ; UNIQUE (uq_users_email) | Account email address; it must be unique. |
| `password_hash` | character varying(255) | no |  |  | Bcrypt hash used to verify the password; the plain password is never stored. |
| `role` | character varying(24) | no |  |  | Role used by authorization checks, such as PLAYER, HOST, or ADMIN. |
| `created_at` | timestamp with time zone | no | `now()` |  | Date and time when the account was created. |
| `school_id` | character varying(20) | no |  | ; UNIQUE (uq_users_school_id) | School ID used to identify the account; it must be unique. |
| `full_name` | character varying(80) | no |  |  | Account holder's name. |