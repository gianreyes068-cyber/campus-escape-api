const { QueryTypes } = require('sequelize');
const { SessionPlayer, sequelize } = require('../models');

function findSeat(sessionId, userId) {
  return SessionPlayer.findOne({
    where: {
      session_id: sessionId,
      user_id: userId,
    },
  });
}

function create(data) {
  return SessionPlayer.create(data);
}

function findLeaderboard(sessionId) {
  return sequelize.query(
    `SELECT
       RANK() OVER (ORDER BY score DESC)::int AS player_rank,
       nickname,
       score,
       current_stage,
       (current_stage = 'gate') AS completed
     FROM session_players
     WHERE session_id = :sessionId
     ORDER BY score DESC, nickname ASC`,
    {
      type: QueryTypes.SELECT,
      replacements: { sessionId },
    }
  );
}

module.exports = { findSeat, create, findLeaderboard };