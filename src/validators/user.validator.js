const { body, param } = require('express-validator');

const idParam = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('id must be a positive whole number.')
    .bail()
    .toInt(),
];

const roleRules = [
  body('role')
    .exists()
    .withMessage('role is required.')
    .bail()
    .isString()
    .withMessage('role must be text.')
    .bail()
    .trim()
    .isIn(['PLAYER', 'HOST', 'ADMIN'])
    .withMessage('role must be PLAYER, HOST, or ADMIN.'),
];

module.exports = { idParam, roleRules };
