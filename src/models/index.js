// Every other file imports this one Sequelize instance.
const { Sequelize, DataTypes } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv];

let sequelize;

if (dbConfig.use_env_variable) {
  const { use_env_variable: variableName, ...options } = dbConfig;
  sequelize = new Sequelize(process.env[variableName], options);
} else {
  sequelize = new Sequelize(
    dbConfig.database,
    dbConfig.username,
    dbConfig.password,
    dbConfig
  );
}

// Load all models after creating the Sequelize instance.
const User = require('./user')(sequelize, DataTypes);
const QuestionSet = require('./question-set')(sequelize, DataTypes);
const Session = require('./session')(sequelize, DataTypes);
const SessionPlayer = require('./session-player')(sequelize, DataTypes);
const Question = require('./question')(sequelize, DataTypes);
const QuestionChoice = require('./question-choice')(sequelize, DataTypes);

// Define the table relationships.
User.hasMany(QuestionSet, { foreignKey: 'user_id' });
QuestionSet.belongsTo(User, { foreignKey: 'user_id' });

QuestionSet.hasMany(Question, { foreignKey: 'question_set_id' });
Question.belongsTo(QuestionSet, { foreignKey: 'question_set_id' });
Question.hasMany(QuestionChoice, { foreignKey: 'question_id' });
QuestionChoice.belongsTo(Question, { foreignKey: 'question_id' });

QuestionSet.hasMany(Session, { foreignKey: 'question_set_id' });
Session.belongsTo(QuestionSet, { foreignKey: 'question_set_id' });

Session.hasMany(SessionPlayer, { foreignKey: 'session_id' });
SessionPlayer.belongsTo(Session, { foreignKey: 'session_id' });

User.hasMany(SessionPlayer, { foreignKey: 'user_id' });
SessionPlayer.belongsTo(User, { foreignKey: 'user_id' });

module.exports = {
  sequelize,
  Sequelize,
  DataTypes,
  User,
  QuestionSet,
  Session,
  SessionPlayer,
  Question,
  QuestionChoice,
};
