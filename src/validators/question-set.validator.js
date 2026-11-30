const { body, param } = require('express-validator');

const idParam = param('id')
  .isInt({ min: 1 })
  .withMessage('id must be a positive whole number.')
  .toInt();

const title = () =>
  body('title')
    .exists()
    .withMessage('title is required.')
    .bail()
    .isString()
    .withMessage('title must be text.')
    .bail()
    .trim()
    .isLength({ min: 3, max: 80 })
    .withMessage('title must be 3 to 80 characters long.');

const description = () =>
  body('description')
    .optional({ values: 'null' })
    .isString()
    .withMessage('description must be text or null.');

const subject = () =>
  body('subject')
    .exists()
    .withMessage('subject is required.')
    .bail()
    .isString()
    .withMessage('subject must be text.')
    .bail()
    .trim()
    .isLength({ min: 1, max: 80 })
    .withMessage('subject must be 1 to 80 characters long.');

const gradeLevel = () =>
  body('grade_level')
    .exists()
    .withMessage('grade_level is required.')
    .bail()
    .isString()
    .withMessage('grade_level must be text.')
    .bail()
    .trim()
    .isLength({ min: 1, max: 40 })
    .withMessage('grade_level must be 1 to 40 characters long.');

const createRules = [title(), description(), subject(), gradeLevel()];

const createQuestionRules = [
  idParam,
  body('question_text')
    .isString().withMessage('question_text must be text.')
    .bail().trim().notEmpty().withMessage('question_text is required.'),
  body('question_type')
    .isIn(['multiple_choice', 'true_false'])
    .withMessage('question_type must be multiple_choice or true_false.'),
  body('difficulty_level')
    .isInt({ min: 1, max: 4 }).withMessage('difficulty_level must be from 1 to 4.')
    .toInt(),
  body('time_limit_sec')
    .optional().isInt({ min: 5, max: 60 })
    .withMessage('time_limit_sec must be from 5 to 60.')
    .toInt(),
  body('choices')
    .isArray({ min: 2, max: 6 }).withMessage('choices must contain 2 to 6 answers.'),
  body('choices.*')
    .isString().withMessage('each choice must be text.')
    .bail().trim().notEmpty().withMessage('choices cannot be empty.'),
  body('correct_index')
    .isInt({ min: 0 }).withMessage('correct_index must be zero or a positive whole number.')
    .toInt()
    .custom((value, { req }) => value < (Array.isArray(req.body.choices) ? req.body.choices.length : 0))
    .withMessage('correct_index must point to one of the provided choices.'),
];

const updateRules = [
  idParam,
  title().optional(),
  description(),
  subject().optional(),
  gradeLevel().optional(),
  body().custom((value) => {
    const allowedFields = ['title', 'description', 'subject', 'grade_level'];
    const hasChange = allowedFields.some((field) =>
      Object.prototype.hasOwnProperty.call(value || {}, field)
    );

    if (!hasChange) {
      throw new Error('Send at least one field to update.');
    }

    return true;
  }),
];

module.exports = { idParam, createRules, createQuestionRules, updateRules };
