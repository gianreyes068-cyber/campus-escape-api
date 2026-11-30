module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'QuestionChoice',
    {
      question_id: { type: DataTypes.INTEGER, primaryKey: true, allowNull: false },
      choice_index: { type: DataTypes.SMALLINT, primaryKey: true, allowNull: false },
      choice_text: { type: DataTypes.TEXT, allowNull: false },
    },
    { tableName: 'question_choices', timestamps: false }
  );
