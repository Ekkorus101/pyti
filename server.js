const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { loadQuestionBank, publicQuestions } = require('./src/question-loader');
const { scoreAnswers } = require('./src/scoring');

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';
const publicDir = path.join(__dirname, 'public');
const questions = loadQuestionBank();

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

function createServer() {
  return http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

      if (request.method === 'GET' && url.pathname === '/api/questions') {
        sendJson(response, 200, { questions: publicQuestions(questions) });
        return;
      }

      if (request.method === 'POST' && url.pathname === '/api/result') {
        const body = await readJsonBody(request);
        const result = scoreAnswers(questions, body.answers);
        sendJson(response, 200, result);
        return;
      }

      if (request.method === 'GET') {
        serveStatic(url.pathname, response);
        return;
      }

      sendJson(response, 405, { error: 'Method not allowed' });
    } catch (error) {
      const status = error.statusCode || 400;
      sendJson(response, status, { error: error.message });
    }
  });
}

function serveStatic(pathname, response) {
  const requestedPath = pathname === '/' ? '/index.html' : pathname;
  const normalizedPath = path.normalize(decodeURIComponent(requestedPath)).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(publicDir, normalizedPath);
  const relativePath = path.relative(publicDir, filePath);

  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    sendJson(response, 403, { error: 'Forbidden' });
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      sendJson(response, error.code === 'ENOENT' ? 404 : 500, { error: 'Not found' });
      return;
    }

    response.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(filePath)] || 'application/octet-stream'
    });
    response.end(content);
  });
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let raw = '';

    request.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        const error = new Error('Request body too large');
        error.statusCode = 413;
        reject(error);
        request.destroy();
      }
    });

    request.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        const error = new Error('Invalid JSON body');
        error.statusCode = 400;
        reject(error);
      }
    });

    request.on('error', reject);
  });
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8'
  });
  response.end(JSON.stringify(payload));
}

if (require.main === module) {
  createServer().listen(port, host, () => {
    console.log(`PYTI server listening at http://${host}:${port}`);
  });
}

module.exports = { createServer };
