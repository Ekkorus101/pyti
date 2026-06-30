const fs = require('node:fs');
const path = require('node:path');
const { dimensions } = require('./pyti-data');

const questionFiles = [
  'questions-action.json',
  'questions-risk.json',
  'questions-gear.json',
  'questions-social.json'
];

const defaultQuestionDir = path.join(__dirname, '..', 'data');

function loadQuestionBank(questionDir = defaultQuestionDir) {
  const banks = questionFiles.map((file) => {
    const fullPath = path.join(questionDir, file);
    const raw = fs.readFileSync(fullPath, 'utf8');
    return JSON.parse(raw);
  });

  validateQuestionBanks(banks);

  return banks.flatMap((bank) =>
    bank.questions.map((question) => ({
      ...question,
      dimension: bank.dimension
    }))
  );
}

function validateQuestionBanks(banks) {
  const expectedDimensions = Object.keys(dimensions);
  const seenDimensions = new Set();
  const seenQuestionIds = new Set();

  for (const bank of banks) {
    if (!bank || typeof bank !== 'object') {
      throw new Error('Question bank must be an object');
    }

    const dimension = dimensions[bank.dimension];
    if (!dimension) {
      throw new Error(`Unknown question dimension: ${bank.dimension}`);
    }

    if (seenDimensions.has(bank.dimension)) {
      throw new Error(`Duplicate question dimension: ${bank.dimension}`);
    }
    seenDimensions.add(bank.dimension);

    if (bank.left !== dimension.left.code || bank.right !== dimension.right.code) {
      throw new Error(`Invalid side codes for dimension: ${bank.dimension}`);
    }

    if (!Array.isArray(bank.questions) || bank.questions.length !== 4) {
      throw new Error(`Dimension ${bank.dimension} must contain exactly 4 questions`);
    }

    for (const question of bank.questions) {
      validateQuestion(bank, question, seenQuestionIds);
    }
  }

  for (const expectedDimension of expectedDimensions) {
    if (!seenDimensions.has(expectedDimension)) {
      throw new Error(`Missing question dimension: ${expectedDimension}`);
    }
  }
}

function validateQuestion(bank, question, seenQuestionIds) {
  if (!question || typeof question !== 'object') {
    throw new Error(`Question in ${bank.dimension} must be an object`);
  }

  if (typeof question.id !== 'string' || question.id.trim() === '') {
    throw new Error(`Question in ${bank.dimension} is missing an id`);
  }

  if (seenQuestionIds.has(question.id)) {
    throw new Error(`Duplicate question id: ${question.id}`);
  }
  seenQuestionIds.add(question.id);

  if (typeof question.text !== 'string' || question.text.trim() === '') {
    throw new Error(`Question ${question.id} is missing text`);
  }

  if (!Array.isArray(question.options) || question.options.length !== 2) {
    throw new Error(`Question ${question.id} must contain exactly 2 options`);
  }

  const values = question.options.map((option) => option && option.value);
  const allowedValues = [bank.left, bank.right];
  if (!allowedValues.every((value) => values.includes(value))) {
    throw new Error(`Question ${question.id} options must include ${bank.left} and ${bank.right}`);
  }

  for (const option of question.options) {
    if (!option || typeof option !== 'object') {
      throw new Error(`Question ${question.id} option must be an object`);
    }

    if (typeof option.label !== 'string' || option.label.trim() === '') {
      throw new Error(`Question ${question.id} option is missing label`);
    }

    if (!allowedValues.includes(option.value)) {
      throw new Error(`Question ${question.id} has invalid option value: ${option.value}`);
    }
  }
}

function publicQuestions(questions) {
  return questions.map(({ id, text, options, dimension }) => ({
    id,
    text,
    dimension,
    options: options.map(({ label, value }) => ({ label, value }))
  }));
}

module.exports = {
  loadQuestionBank,
  publicQuestions,
  validateQuestionBanks
};
