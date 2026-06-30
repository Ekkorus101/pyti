const assert = require('node:assert/strict');
const test = require('node:test');
const { loadQuestionBank, validateQuestionBanks } = require('../src/question-loader');

test('loads 16 questions from four dimension JSON files', () => {
  const questions = loadQuestionBank();
  const ids = new Set(questions.map((question) => question.id));

  assert.equal(questions.length, 16);
  assert.equal(ids.size, 16);
  assert.deepEqual(
    countBy(questions, 'dimension'),
    {
      action: 4,
      risk: 4,
      gear: 4,
      social: 4
    }
  );
});

test('rejects invalid question bank structure', () => {
  assert.throws(
    () =>
      validateQuestionBanks([
        {
          dimension: 'action',
          left: 'P',
          right: 'T',
          questions: []
        }
      ]),
    /exactly 4 questions/
  );
});

test('rejects duplicate question ids', () => {
  const bank = {
    dimension: 'action',
    left: 'P',
    right: 'T',
    questions: [1, 2, 3, 4].map(() => ({
      id: 'same-id',
      text: 'Question text',
      options: [
        { label: 'P answer', value: 'P' },
        { label: 'T answer', value: 'T' }
      ]
    }))
  };

  assert.throws(
    () =>
      validateQuestionBanks([
        bank,
        dimensionBank('risk', 'B', 'C'),
        dimensionBank('gear', 'G', 'M'),
        dimensionBank('social', 'S', 'L')
      ]),
    /Duplicate question id/
  );
});

function dimensionBank(dimension, left, right) {
  return {
    dimension,
    left,
    right,
    questions: [1, 2, 3, 4].map((number) => ({
      id: `${dimension}-${number}`,
      text: `${dimension} question ${number}`,
      options: [
        { label: `${left} answer`, value: left },
        { label: `${right} answer`, value: right }
      ]
    }))
  };
}

function countBy(items, key) {
  return items.reduce((counts, item) => {
    counts[item[key]] = (counts[item[key]] || 0) + 1;
    return counts;
  }, {});
}
