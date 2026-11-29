const sessionService = require('./session.service');
const repository = require('../repositories/session-player.repository');
const { sequelize } = require('../models');
const { QueryTypes } = require('sequelize');
const { pointsFor } = require('./scoring');
const { badRequest, conflict, forbidden, notFound } = require('../errors/app-error');
const { constraintOf } = require('../errors/db-errors');

async function findOne(sql, replacements, transaction) {
  const rows = await sequelize.query(sql, {
    type: QueryTypes.SELECT,
    replacements,
    transaction,
  });

  return rows[0] || null;
}

async function findMany(sql, replacements, transaction) {
  return sequelize.query(sql, {
    type: QueryTypes.SELECT,
    replacements,
    transaction,
  });
}

async function join(joinCode, nickname, user) {
  const session = await sessionService.getByCode(joinCode);

  // A returning account keeps its original seat and nickname.
  const existingSeat = await repository.findSeat(
    session.session_id,
    user.user_id
  );

  if (existingSeat) {
    return { session, player: existingSeat, created: false };
  }

  // Only new players may join while the session is waiting.
  if (session.status !== 'waiting') {
    throw conflict(
      'SESSION_NOT_JOINABLE',
      'This session is not accepting new players.'
    );
  }

  try {
    const player = await repository.create({
      session_id: session.session_id,
      user_id: user.user_id,
      nickname,
    });

    return { session, player, created: true };
  } catch (error) {
    if (constraintOf(error) !== 'uq_session_players_session_user') {
      throw error;
    }

    const seatCreatedByOtherRequest = await repository.findSeat(
      session.session_id,
      user.user_id
    );

    if (!seatCreatedByOtherRequest) {
      throw error;
    }

    return {
      session,
      player: seatCreatedByOtherRequest,
      created: false,
    };
  }
}

async function leaderboard(joinCode) {
  const session = await sessionService.getByCode(joinCode);
  const rows = await repository.findLeaderboard(session.session_id);

  return {
    join_code: String(session.join_code),
    status: session.status,
    players: rows.map((row) => ({
      rank: Number(row.player_rank),
      nickname: String(row.nickname),
      score: Number(row.score),
      current_stage: row.current_stage,
      completed: Boolean(row.completed),
    })),
  };
}

async function currentQuestion(joinCode, user) {
  return sequelize.transaction(async (transaction) => {
    const session = await findOne(
      `SELECT session_id, question_set_id, status
       FROM sessions
       WHERE join_code = :joinCode
       FOR UPDATE`,
      { joinCode },
      transaction
    );

    if (!session) {
      throw notFound(
        'SESSION_NOT_FOUND',
        `No session has the join code ${joinCode}.`
      );
    }

    if (session.status !== 'playing') {
      throw conflict(
        'SESSION_NOT_PLAYING',
        'A question is available only while the session is playing.'
      );
    }

    const player = await findOne(
      `SELECT player_id, current_question_id, question_started_at
       FROM session_players
       WHERE session_id = :sessionId AND user_id = :userId
       FOR UPDATE`,
      { sessionId: session.session_id, userId: user.user_id },
      transaction
    );

    if (!player) {
      throw forbidden('Join this session before requesting a question.');
    }

    let question = null;

    // Repeated requests return the active question without restarting its timer.
    if (player.current_question_id) {
      question = await findOne(
        `SELECT question_id, question_text, question_type,
                difficulty_level, time_limit_sec
         FROM questions
         WHERE question_id = :questionId
           AND question_set_id = :questionSetId`,
        {
          questionId: player.current_question_id,
          questionSetId: session.question_set_id,
        },
        transaction
      );
    }

    // If there is no active question, choose the next unanswered question.
    if (!question) {
      question = await findOne(
        `SELECT q.question_id, q.question_text, q.question_type,
                q.difficulty_level, q.time_limit_sec
         FROM questions q
         WHERE q.question_set_id = :questionSetId
           AND NOT EXISTS (
             SELECT 1
             FROM answers a
             WHERE a.player_id = :playerId
               AND a.question_id = q.question_id
           )
         ORDER BY q.question_id ASC
         LIMIT 1`,
        {
          questionSetId: session.question_set_id,
          playerId: player.player_id,
        },
        transaction
      );
    }

    // No unanswered questions means the player has completed the set.
    if (!question) {
      await sequelize.query(
        `UPDATE session_players
         SET current_question_id = NULL,
             question_started_at = NULL,
             current_stage = 'gate'
         WHERE player_id = :playerId`,
        {
          replacements: { playerId: player.player_id },
          transaction,
        }
      );

      return { completed: true, question: null, choices: [] };
    }

    let questionStartedAt = player.question_started_at;

    // Start the timer for a new question, but do not reset it on repeated GETs.
    if (
      Number(player.current_question_id) !== Number(question.question_id) ||
      !questionStartedAt
    ) {
      const started = await findOne(
        `UPDATE session_players
         SET current_question_id = :questionId,
             question_started_at = NOW()
         WHERE player_id = :playerId
         RETURNING question_started_at`,
        {
          questionId: question.question_id,
          playerId: player.player_id,
        },
        transaction
      );

      questionStartedAt = started.question_started_at;
    }

    const choices = await findMany(
      `SELECT choice_index, choice_text
       FROM question_choices
       WHERE question_id = :questionId
       ORDER BY choice_index ASC`,
      { questionId: question.question_id },
      transaction
    );

    return {
      completed: false,
      question: {
        question_id: question.question_id,
        question_text: question.question_text,
        question_type: question.question_type,
        difficulty_level: Number(question.difficulty_level),
        time_limit_sec: Number(question.time_limit_sec),
        started_at: questionStartedAt,
      },
      choices,
    };
  });
}

async function answer(joinCode, questionId, choiceIndex, user) {
  return sequelize.transaction(async (transaction) => {
    const session = await findOne(
      `SELECT session_id, question_set_id, status
       FROM sessions
       WHERE join_code = :joinCode
       FOR UPDATE`,
      { joinCode },
      transaction
    );

    if (!session) {
      throw notFound(
        'SESSION_NOT_FOUND',
        `No session has the join code ${joinCode}.`
      );
    }

    if (session.status !== 'playing') {
      throw conflict(
        'SESSION_NOT_PLAYING',
        'Answers can only be submitted while the session is playing.'
      );
    }

    const player = await findOne(
      `SELECT player_id, score, current_stage,
              current_question_id, question_started_at
       FROM session_players
       WHERE session_id = :sessionId AND user_id = :userId
       FOR UPDATE`,
      { sessionId: session.session_id, userId: user.user_id },
      transaction
    );

    if (!player) {
      throw forbidden('Join this session before submitting an answer.');
    }

    const question = await findOne(
      `SELECT question_id, correct_index, difficulty_level, time_limit_sec
       FROM questions
       WHERE question_id = :questionId
         AND question_set_id = :questionSetId`,
      { questionId, questionSetId: session.question_set_id },
      transaction
    );

    if (!question) {
      throw notFound(
        'QUESTION_NOT_FOUND',
        'That question does not belong to this session.'
      );
    }

    const choice = await findOne(
      `SELECT choice_index
       FROM question_choices
       WHERE question_id = :questionId AND choice_index = :choiceIndex`,
      { questionId, choiceIndex },
      transaction
    );

    if (!choice) {
      throw badRequest(
        'INVALID_CHOICE',
        'That choice does not belong to this question.'
      );
    }

    const existingAnswer = await findOne(
      `SELECT answer_id
       FROM answers
       WHERE player_id = :playerId AND question_id = :questionId`,
      { playerId: player.player_id, questionId },
      transaction
    );

    if (existingAnswer) {
      throw conflict(
        'QUESTION_ALREADY_ANSWERED',
        'You have already answered this question.'
      );
    }

    if (
      Number(player.current_question_id) !== Number(question.question_id) ||
      !player.question_started_at
    ) {
      throw conflict(
        'QUESTION_NOT_CURRENT',
        'Request your current question before submitting an answer.'
      );
    }

    const timing = await findOne(
      `SELECT GREATEST(
         0,
         FLOOR(
           EXTRACT(EPOCH FROM (clock_timestamp() - :startedAt)) * 1000
         )
       )::int AS elapsed_ms`,
      { startedAt: player.question_started_at },
      transaction
    );

    const isCorrect =
      Number(choiceIndex) === Number(question.correct_index);

    const points = pointsFor(
      question,
      isCorrect,
      Number(timing.elapsed_ms)
    );

    await sequelize.query(
      `INSERT INTO answers
         (player_id, question_id, choice_index, is_correct, answered_at)
       VALUES
         (:playerId, :questionId, :choiceIndex, :isCorrect, clock_timestamp())`,
      {
        replacements: {
          playerId: player.player_id,
          questionId,
          choiceIndex,
          isCorrect,
        },
        transaction,
      }
    );

    const total = await findOne(
      `SELECT COUNT(*)::int AS total
       FROM questions
       WHERE question_set_id = :questionSetId`,
      { questionSetId: session.question_set_id },
      transaction
    );

    const answered = await findOne(
      `SELECT COUNT(DISTINCT a.question_id)::int AS count
       FROM answers a
       JOIN questions q ON q.question_id = a.question_id
       WHERE a.player_id = :playerId
         AND q.question_set_id = :questionSetId`,
      {
        playerId: player.player_id,
        questionSetId: session.question_set_id,
      },
      transaction
    );

    const completed = Number(answered.count) >= Number(total.total);
    const currentStage = completed ? 'gate' : 'ict';

    const updated = await findOne(
      `UPDATE session_players
       SET score = score + :points,
           current_stage = :currentStage,
           current_question_id = NULL,
           question_started_at = NULL
       WHERE player_id = :playerId
       RETURNING score, current_stage`,
      {
        points,
        currentStage,
        playerId: player.player_id,
      },
      transaction
    );

    return {
      question_id: question.question_id,
      correct: isCorrect,
      points_awarded: points,
      elapsed_ms: Number(timing.elapsed_ms),
      score: Number(updated.score),
      current_stage: updated.current_stage,
      completed,
    };
  });
}

module.exports = { join, currentQuestion, answer, leaderboard };