const { QuestionSet, Question, QuestionChoice, sequelize } = require('../models');

const SORTABLE_COLUMNS = [
  'question_set_id',
  'title',
  'subject',
  'grade_level',
  'created_at',
];

function findAllByOwner(userId) {
  return QuestionSet.findAll({
    where: { user_id: userId },
    order: [['question_set_id', 'ASC']],
  });
}

function findAndCountByOwner(
  userId,
  { limit, offset, sort = 'question_set_id', order = 'asc' }
) {
  // Keep sorting restricted to known database columns.
  const sortColumn = SORTABLE_COLUMNS.includes(sort) ? sort : 'question_set_id';
  const sortOrder = order.toLowerCase() === 'desc' ? 'DESC' : 'ASC';

  const orderBy = [[sortColumn, sortOrder]];

  // Add a stable tie-breaker when sorting by another column.
  if (sortColumn !== 'question_set_id') {
    orderBy.push(['question_set_id', 'ASC']);
  }

  return QuestionSet.findAndCountAll({
    where: { user_id: userId },
    limit,
    offset,
    order: orderBy,
  });
}

function findById(id) {
  return QuestionSet.findByPk(id);
}

function create(data) {
  return QuestionSet.create(data);
}

function createQuestion(questionSetId, data) {
  return sequelize.transaction(async (transaction) => {
    const question = await Question.create(
      {
        question_set_id: questionSetId,
        question_text: data.question_text,
        question_type: data.question_type,
        difficulty_level: data.difficulty_level,
        time_limit_sec: data.time_limit_sec || 20,
        correct_index: data.correct_index,
      },
      { transaction }
    );

    const choices = await QuestionChoice.bulkCreate(
      data.choices.map((choice_text, choice_index) => ({
        question_id: question.question_id,
        choice_index,
        choice_text,
      })),
      { transaction }
    );

    return {
      question_id: question.question_id,
      question_set_id: question.question_set_id,
      question_text: question.question_text,
      question_type: question.question_type,
      difficulty_level: question.difficulty_level,
      time_limit_sec: question.time_limit_sec,
      correct_index: question.correct_index,
      choices: choices.map((choice) => ({
        choice_index: choice.choice_index,
        choice_text: choice.choice_text,
      })),
    };
  });
}

function update(questionSet, changes) {
  return questionSet.update(changes);
}

function remove(questionSet) {
  return questionSet.destroy();
}

module.exports = {
  findAllByOwner,
  findAndCountByOwner,
  findById,
  create,
  createQuestion,
  update,
  remove,
};
