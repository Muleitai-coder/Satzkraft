const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const host = '127.0.0.1';
const workingApp = process.argv.includes('--arbeitsversion');
const port = workingApp ? 4198 : Number(process.env.PORT) || 4173;
const root = path.resolve(__dirname, '../..');
// This server also powers `npm run dev`: never expose the repository itself.
const reviewFiles = new Set([
  'qa/preview/beta-app.html',
  'qa/preview/example-data.js',
  'qa/preview/program-collection.html',
  'TESTBACKUP-AUSWERTUNG.json', // Synthetic fixture for the local working profile and explicit preview.
  'qa/preview/berlin-neon.html',
  'qa/preview/design-system.html',
  'docs/design/handbook.html',
  'docs/design/aktivitaet-entwurf.html',
  'docs/design/design-tokens.json',
  'src/styles/tokens.css',
]);
const publicFiles = new Set([
  'index.html', 'manifest.json', 'sw.js', 'icon-192.png', 'icon-512.png', 'uebungen.json',
  ...reviewFiles, // Local review surfaces; never part of publish/native/cache lists.
  'brand/logo-horizontal.svg',
  'brand/logo-horizontal-acid.svg',
  'brand/logo-horizontal-paper.svg',
  'brand/symbol.svg',
  'brand/symbol-acid.svg',
  'brand/symbol-paper.svg',
  'brand/symbol-small.svg',
  'brand/symbol-small-acid.svg',
  'brand/symbol-small-paper.svg',
  'favicon.ico',
  'favicon.svg',
  'favicon-16.png',
  'favicon-32.png',
  'apple-touch-icon-180.png',
  'js/progression.js', 'vendor/jspdf.umd.min.js', 'vendor/LICENSE-jsPDF.txt',
  'fonts/hanken-grotesk-latin.woff2', 'fonts/jetbrains-mono-latin.woff2',
  'fonts/hanken-grotesk-pdf.ttf', 'fonts/OFL-Hanken-Grotesk.txt',
  'programme/gym-ganzkoerper-beginner.json', 'programme/gym-ganzkoerper-fortgeschritten.json',
  'programme/calisthenics-einstieg.json', 'programme/hybrid-gym-calisthenics.json',
]);
const nativeFiles = new Set([...publicFiles].filter(file => !reviewFiles.has(file)).concat(['native-app.js', 'native-bridge.js', 'native.css',
  'cordova.js', 'cordova_plugins.js']));
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

function resolveRequestPath(requestUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(
      new URL(requestUrl, `http://${host}:${port}`).pathname
    );
  } catch {
    return null;
  }

  if (pathname.endsWith('/')) pathname += 'index.html';
  const resource = pathname.slice(1);
  if (!(publicFiles.has(resource) ||
      (resource.startsWith('native/www/') && nativeFiles.has(resource.slice('native/www/'.length))))) return null;
  const filePath = path.resolve(root, `.${pathname}`);
  if (filePath !== root && !filePath.startsWith(`${root}${path.sep}`)) {
    return null;
  }
  return filePath;
}

function createStaticServer() {
return http.createServer((request, response) => {
  let authority;
  try { authority = new URL(`http://${request.headers.host}`); } catch { /* reject below */ }
  if (!authority || authority.username || authority.password || authority.pathname !== '/' ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(authority.hostname) ||
      Number(authority.port || 80) !== request.socket.localPort ||
      (request.headers.origin && request.headers.origin !== authority.origin) ||
      !request.url.startsWith('/') || request.url.startsWith('//')) {
    response.writeHead(403); response.end('Forbidden'); return;
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end('Method Not Allowed');
    return;
  }

  const filePath = resolveRequestPath(request.url);
  if (!filePath) {
    response.writeHead(400);
    response.end('Bad Request');
    return;
  }

  fs.realpath(filePath, (pathError, resolved) => {
    if (pathError || resolved !== filePath) {
      response.writeHead(404); response.end('Not Found'); return;
    }
  fs.stat(filePath, (statError, stats) => {
    if (statError || !stats.isFile()) {
      response.writeHead(404);
      response.end('Not Found');
      return;
    }

    response.writeHead(200, {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Type':
        mimeTypes[path.extname(filePath).toLowerCase()] ||
        'application/octet-stream',
    });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    fs.createReadStream(filePath).pipe(response);
  });
  });
});
}

if (require.main === module) {
const server = createStaticServer();
server.listen(port, host, () => {
  if (workingApp) console.log('Satzkraft · Berlin Neon · Arbeitsversion  http://localhost:4198/');
});

function closeServer() {
  server.close(() => process.exit(0));
}

process.on('SIGINT', closeServer);
process.on('SIGTERM', closeServer);
}

module.exports = { createStaticServer };
