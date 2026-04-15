const http = require('http');
const path = require('path');
const fs = require('fs');

const port = process.env.PORT || 3000;
const buildDir = path.join(__dirname, 'build');

function sendFile(res, filePath, contentType) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }
    if (contentType) {
      res.setHeader('Content-Type', contentType);
    }
    res.end(data);
  });
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];

  if (urlPath === '/' || urlPath === '') {
    const indexPath = path.join(buildDir, 'index.html');
    sendFile(res, indexPath, 'text/html; charset=utf-8');
    return;
  }

  const filePath = path.join(buildDir, urlPath);
  const ext = path.extname(filePath);

  fs.stat(filePath, (err, stats) => {
    if (!err && stats.isFile()) {
      const type = mimeTypes[ext] || 'application/octet-stream';
      sendFile(res, filePath, type);
      return;
    }

    const indexPath = path.join(buildDir, 'index.html');
    sendFile(res, indexPath, 'text/html; charset=utf-8');
  });
});

server.listen(port, () => {
  console.log(`Frontend está rodando em http://localhost:${port}`);
});
