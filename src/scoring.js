const { dimensions, typeResults } = require('./pyti-data');

const dimensionOrder = ['action', 'risk', 'gear', 'social'];
const tieBreakers = {
  action: 'P',
  risk: 'B',
  gear: 'G',
  social: 'S'
};

function scoreAnswers(questions, answers) {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('Questions are required');
  }

  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
    throw new Error('Answers must be an object keyed by question id');
  }

  const questionById = new Map(questions.map((question) => [question.id, question]));
  const unknownAnswer = Object.keys(answers).find((questionId) => !questionById.has(questionId));
  if (unknownAnswer) {
    throw new Error(`Unknown question id: ${unknownAnswer}`);
  }

  const counts = {};
  for (const dimensionKey of dimensionOrder) {
    const dimension = dimensions[dimensionKey];
    counts[dimensionKey] = {
      [dimension.left.code]: 0,
      [dimension.right.code]: 0
    };
  }

  for (const question of questions) {
    const answerValue = answers[question.id];
    if (typeof answerValue !== 'string') {
      throw new Error(`Missing answer for question: ${question.id}`);
    }

    const validValues = question.options.map((option) => option.value);
    if (!validValues.includes(answerValue)) {
      throw new Error(`Invalid answer for question: ${question.id}`);
    }

    counts[question.dimension][answerValue] += 1;
  }

  const type = dimensionOrder
    .map((dimensionKey) => {
      const dimension = dimensions[dimensionKey];
      const leftCode = dimension.left.code;
      const rightCode = dimension.right.code;
      const dimensionCounts = counts[dimensionKey];

      if (dimensionCounts[leftCode] === dimensionCounts[rightCode]) {
        return tieBreakers[dimensionKey];
      }

      return dimensionCounts[leftCode] > dimensionCounts[rightCode] ? leftCode : rightCode;
    })
    .join('');

  const result = typeResults[type];
  if (!result) {
    throw new Error(`No result found for type: ${type}`);
  }

  return {
    type,
    title: result.title,
    traits: result.traits,
    description: result.description,
    catchphrase: result.catchphrase,
    dimensions: dimensionOrder.map((dimensionKey, index) => {
      const code = type[index];
      return {
        key: dimensionKey,
        name: dimensions[dimensionKey].name,
        code,
        label: labelForCode(dimensionKey, code),
        counts: counts[dimensionKey]
      };
    })
  };
}

function labelForCode(dimensionKey, code) {
  const dimension = dimensions[dimensionKey];
  if (dimension.left.code === code) {
    return dimension.left.label;
  }
  if (dimension.right.code === code) {
    return dimension.right.label;
  }
  throw new Error(`Unknown code ${code} for dimension ${dimensionKey}`);
}

module.exports = {
  dimensionOrder,
  scoreAnswers,
  tieBreakers
};
