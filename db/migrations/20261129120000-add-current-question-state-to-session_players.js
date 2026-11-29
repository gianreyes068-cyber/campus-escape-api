'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('session_players', 'current_question_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'questions',
        key: 'question_id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });

    await queryInterface.addColumn('session_players', 'question_started_at', {
      type: Sequelize.DATE,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('session_players', 'question_started_at');
    await queryInterface.removeColumn('session_players', 'current_question_id');
  },
};