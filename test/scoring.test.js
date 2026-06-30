const assert = require('node:assert/strict');
const test = require('node:test');
const { loadQuestionBank } = require('../src/question-loader');
const { scoreAnswers } = require('../src/scoring');

const questions = loadQuestionBank();

test('scores all left-side answers as PBGS', () => {
  const answers = answersByDimension({
    action: 'P',
    risk: 'B',
    gear: 'G',
    social: 'S'
  });

  const result = scoreAnswers(questions, answers);

  assert.equal(result.type, 'PBGS');
  assert.equal(result.title, '岩馆显眼包');
});

test('scores all right-side answers as TCML', () => {
  const answers = answersByDimension({
    action: 'T',
    risk: 'C',
    gear: 'M',
    social: 'L'
  });

  const result = scoreAnswers(questions, answers);

  assert.equal(result.type, 'TCML');
  assert.equal(result.title, '哲学攀岩者');
});

test('uses fixed left-side tie breakers', () => {
  const answers = {};

  for (const dimension of ['action', 'risk', 'gear', 'social']) {
    const dimensionQuestions = questions.filter((question) => question.dimension === dimension);
    answers[dimensionQuestions[0].id] = dimensionQuestions[0].options[0].value;
    answers[dimensionQuestions[1].id] = dimensionQuestions[1].options[0].value;
    answers[dimensionQuestions[2].id] = dimensionQuestions[2].options[1].value;
    answers[dimensionQuestions[3].id] = dimensionQuestions[3].options[1].value;
  }

  const result = scoreAnswers(questions, answers);

  assert.equal(result.type, 'PBGS');
});

test('rejects unknown question ids', () => {
  const answers = answersByDimension({
    action: 'P',
    risk: 'B',
    gear: 'G',
    social: 'S'
  });
  answers['unknown-question'] = 'P';

  assert.throws(() => scoreAnswers(questions, answers), /Unknown question id/);
});

test('rejects missing answers', () => {
  const answers = answersByDimension({
    action: 'P',
    risk: 'B',
    gear: 'G',
    social: 'S'
  });
  delete answers[questions[0].id];

  assert.throws(() => scoreAnswers(questions, answers), /Missing answer/);
});

test('rejects invalid answer values', () => {
  const answers = answersByDimension({
    action: 'P',
    risk: 'B',
    gear: 'G',
    social: 'S'
  });
  answers[questions[0].id] = 'X';

  assert.throws(() => scoreAnswers(questions, answers), /Invalid answer/);
});

function answersByDimension(values) {
  return Object.fromEntries(
    questions.map((question) => [question.id, values[question.dimension]])
  );
}
