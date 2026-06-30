const assert = require('node:assert/strict');
const test = require('node:test');
const { createServer } = require('../server');
const { loadQuestionBank } = require('../src/question-loader');

test('GET /api/questions returns all public questions', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/questions`);
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.equal(payload.questions.length, 16);
    assert.deepEqual(Object.keys(payload.questions[0]).sort(), ['dimension', 'id', 'options', 'text']);
  });
});

test('POST /api/result returns a complete result for valid answers', async () => {
  await withServer(async (baseUrl) => {
    const questions = loadQuestionBank();
    const answers = Object.fromEntries(
      questions.map((question) => [question.id, question.options[0].value])
    );

    const response = await fetch(`${baseUrl}/api/result`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers })
    });
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.equal(payload.type, 'PBGS');
    assert.equal(payload.title, '岩馆显眼包');
    assert.equal(payload.dimensions.length, 4);
  });
});

test('POST /api/result rejects invalid JSON', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/result`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{'
    });
    const payload = await response.json();

    assert.equal(response.status, 400);
    assert.match(payload.error, /Invalid JSON body/);
  });
});

test('POST /api/result rejects invalid answers', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/result`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers: { 'action-1': 'X' } })
    });
    const payload = await response.json();

    assert.equal(response.status, 400);
    assert.match(payload.error, /Missing answer|Invalid answer/);
  });
});

async function withServer(callback) {
  const server = createServer();

  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    await callback(baseUrl);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}
