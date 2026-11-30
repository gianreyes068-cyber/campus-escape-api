module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Question',
    {
      question_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      question_set_id: { type: DataTypes.INTEGER, allowNull: false },
      question_text: { type: DataTypes.TEXT, allowNull: false },
      question_type: { type: DataTypes.STRING(24), allowNull: false },
      difficulty_level: { type: DataTypes.SMALLINT, allowNull: false },
      time_limit_sec: { type: DataTypes.SMALLINT, allowNull: false, defaultValue: 20 },
      correct_index: { type: DataTypes.SMALLINT, allowNull: false },
    },
    { tableName: 'questions', timestamps: false }
  );
