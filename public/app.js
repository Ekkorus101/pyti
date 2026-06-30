const state = {
  questions: [],
  answers: {},
  index: 0
};

const elements = {
  quiz: document.querySelector('#quiz'),
  result: document.querySelector('#result'),
  progressText: document.querySelector('#progressText'),
  dimensionText: document.querySelector('#dimensionText'),
  progressBar: document.querySelector('#progressBar'),
  questionText: document.querySelector('#questionText'),
  options: document.querySelector('#options'),
  prevButton: document.querySelector('#prevButton'),
  nextButton: document.querySelector('#nextButton'),
  restartButton: document.querySelector('#restartButton'),
  errorMessage: document.querySelector('#errorMessage'),
  resultType: document.querySelector('#resultType'),
  resultTitle: document.querySelector('#resultTitle'),
  traitList: document.querySelector('#traitList'),
  resultDescription: document.querySelector('#resultDescription'),
  catchphrase: document.querySelector('#catchphrase'),
  dimensionList: document.querySelector('#dimensionList')
};

const dimensionNames = {
  action: '出手哲学',
  risk: '风险态度',
  gear: '装备理念',
  social: '社交模式'
};

async function init() {
  bindEvents();

  try {
    const response = await fetch('/api/questions');
    if (!response.ok) {
      throw new Error('题目加载失败');
    }

    const payload = await response.json();
    state.questions = payload.questions;
    renderQuestion();
  } catch (error) {
    showError(error.message);
  }
}

function bindEvents() {
  elements.prevButton.addEventListener('click', () => {
    if (state.index > 0) {
      state.index -= 1;
      renderQuestion();
    }
  });

  elements.nextButton.addEventListener('click', async () => {
    const current = currentQuestion();
    if (!state.answers[current.id]) {
      showError('先选一个更像你的答案。');
      return;
    }

    hideError();
    if (state.index === state.questions.length - 1) {
      await submitResult();
      return;
    }

    state.index += 1;
    renderQuestion();
  });

  elements.restartButton.addEventListener('click', () => {
    state.answers = {};
    state.index = 0;
    elements.result.classList.add('hidden');
    elements.quiz.classList.remove('hidden');
    hideError();
    renderQuestion();
  });
}

function renderQuestion() {
  const question = currentQuestion();
  if (!question) {
    return;
  }

  const answeredCount = Object.keys(state.answers).length;
  const total = state.questions.length;
  elements.progressText.textContent = `${state.index + 1} / ${total}`;
  elements.dimensionText.textContent = dimensionNames[question.dimension] || question.dimension;
  elements.progressBar.style.width = `${Math.round((answeredCount / total) * 100)}%`;
  elements.questionText.textContent = question.text;
  elements.prevButton.disabled = state.index === 0;
  elements.nextButton.textContent = state.index === total - 1 ? '查看结果' : '下一题';

  elements.options.replaceChildren(
    ...question.options.map((option) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'option';
      button.textContent = option.label;
      button.setAttribute('aria-pressed', String(state.answers[question.id] === option.value));

      if (state.answers[question.id] === option.value) {
        button.classList.add('selected');
      }

      button.addEventListener('click', () => {
        state.answers[question.id] = option.value;
        hideError();
        renderQuestion();
      });

      return button;
    })
  );
}

async function submitResult() {
  try {
    const response = await fetch('/api/result', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers: state.answers })
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || '结果计算失败');
    }

    renderResult(payload);
  } catch (error) {
    showError(error.message);
  }
}

function renderResult(result) {
  elements.quiz.classList.add('hidden');
  elements.result.classList.remove('hidden');
  elements.resultType.textContent = result.type;
  elements.resultTitle.textContent = `「${result.title}」`;
  elements.resultDescription.textContent = result.description;
  elements.catchphrase.textContent = `口头禅：${result.catchphrase}`;

  elements.traitList.replaceChildren(
    ...result.traits.map((trait) => {
      const item = document.createElement('span');
      item.textContent = trait;
      return item;
    })
  );

  elements.dimensionList.replaceChildren(
    ...result.dimensions.map((dimension) => {
      const item = document.createElement('span');
      item.textContent = `${dimension.name}: ${dimension.code} ${dimension.label}`;
      return item;
    })
  );
}

function currentQuestion() {
  return state.questions[state.index];
}

function showError(message) {
  elements.errorMessage.textContent = message;
  elements.errorMessage.classList.remove('hidden');
}

function hideError() {
  elements.errorMessage.classList.add('hidden');
}

init();
