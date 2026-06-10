const { body, param } = require('express-validator');
const { validationResult } = require('express-validator');

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ error: 'validation_failed', details: errors.array() });
  next();
}

const registerValidators = [
  body('email').isEmail().withMessage('valid email required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('password min 6 chars'),
  body('name').optional().isString().trim().escape(),
  body('is_host').optional().toBoolean(),
  handleValidation
];

const loginValidators = [
  body('email').isEmail().withMessage('valid email required').normalizeEmail(),
  body('password').exists().withMessage('password required'),
  handleValidation
];

const createTestValidators = [
  body('title').isLength({ min: 1 }).withMessage('title required').trim().escape(),
  body('password').optional().isString().trim().escape(),
  handleValidation
];

const submitValidators = [
  body('participant_name').isLength({ min: 1 }).withMessage('participant_name required').trim().escape(),
  body('answers').isArray().withMessage('answers must be an array'),
  body('answers.*.question_id').isUUID().withMessage('question_id must be uuid'),
  body('answers.*.answer').optional().trim().escape(),
  handleValidation
];

const createQuestionValidators = [
  body('test_id').isUUID().withMessage('valid test_id required'),
  body('prompt').isLength({ min: 1 }).withMessage('prompt required').trim().escape(),
  body('choices').isArray().withMessage('choices must be array'),
  body('choices.*').optional().trim().escape(),
  body('answer').exists().withMessage('answer required').trim().escape(),
  handleValidation
];

const createAccountValidators = [
  body('organization_name').optional().isString().trim().escape(),
  body('phone').optional().isString().trim().escape(),
  body('plan').optional().isIn(['free','monthly','yearly','lifetime']),
  body('payment_number').optional().isString().trim().escape(),
  handleValidation
];

module.exports = {
  registerValidators,
  loginValidators,
  createTestValidators,
  submitValidators,
  createQuestionValidators,
  createAccountValidators
};
