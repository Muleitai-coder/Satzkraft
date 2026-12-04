const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const netlifyConfig = fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8');
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const expected = [
  'apple-touch-icon-180.png',
  'brand/logo-horizontal-acid.svg',
  'brand/logo-horizontal-paper.svg',
  'brand/logo-horizontal.svg',
  'brand/symbol-acid.svg',
  'brand/symbol-paper.svg',
  'brand/symbol-small-acid.svg',
  'brand/symbol-small-paper.svg',
  'brand/symbol-small.svg',
  'brand/symbol.svg',
  'favicon-16.png',
  'favicon-32.png',
  'favicon.ico',
  'favicon.svg',
  'fonts/OFL-Hanken-Grotesk.txt',
  'fonts/hanken-grotesk-latin.woff2',
  'fonts/hanken-grotesk-pdf.ttf',
  'fonts/jetbrains-mono-latin.woff2',
  'icon-192.png',
  'icon-512.png',
  'index.html',
  'js/progression.js',
  'manifest.json',
  'programme/calisthenics-einstieg.json',
  'programme/gym-ganzkoerper-beginner.json',
  'programme/gym-ganzkoerper-fortgeschritten.json',
  'programme/hybrid-gym-calisthenics.json',
  'sw.js',
  'uebungen.json',
  'vendor/LICENSE-jsPDF.txt',
  'vendor/jspdf.umd.min.js'
];

function filesBelow(directory, prefix = '') {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const relative = path.posix.join(prefix, entry.name);
    return entry.isDirectory() ? filesBelow(path.join(directory, entry.name), relative) : [relative];
  });
}

test('creates a minimal Netlify publish directory without repository internals', () => {
  execFileSync(process.execPath, ['scripts/prepare-netlify.mjs'], { cwd: root });
  assert.deepEqual(filesBelow(output).sort(), expected);
  for (const excluded of ['README.md', 'BRIEFING-CODEX.md', 'docs', 'tests', 'test-programme', 'package.json', 'netlify', 'qa']) {
    assert.equal(fs.existsSync(path.join(output, excluded)), false, `${excluded} darf nicht veröffentlicht werden`);
  }
  for (const relative of expected) {
    assert.deepEqual(fs.readFileSync(path.join(output, relative)), fs.readFileSync(path.join(root, relative)), `${relative} muss bytegleich kopiert werden`);
  }
  const serviceWorker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const cachedAssets = JSON.parse(serviceWorker.match(/^var ASSETS = (\[.*\]);$/m)[1]);
  const manifest = JSON.parse(fs.readFileSync(path.join(output, 'manifest.json'), 'utf8'));
  const html = fs.readFileSync(path.join(output, 'index.html'), 'utf8');
  const touchIcon = html.match(/<link rel="apple-touch-icon"[^>]+href="([^"]+)"/)[1];
  for (const ref of [touchIcon, ...manifest.icons.map(icon => icon.src)]) {
    const url = new URL(ref, 'https://satzkraft.example/');
    assert.ok(url.searchParams.get('v'), `Versionskennung im Home-Bildschirm-Symbol fehlt: ${ref}`);
    assert.ok(expected.includes(url.pathname.slice(1)), `Bild fehlt im Paket: ${ref}`);
    assert.ok(cachedAssets.includes('./' + ref), `Vollständige Icon-URL fehlt im Offline-Cache: ${ref}`);
  }
  for (const relative of expected.filter(file => !['sw.js'].includes(file))) {
    if (relative === 'index.html') assert.match(serviceWorker, /\.\/index\.html/);
    else assert.ok(serviceWorker.includes(`./${relative}`), `${relative} fehlt im Offline-Cache`);
  }
});

test('publishes only dist without the removed server function', () => {
  assert.equal(packageJson.scripts.build, 'node scripts/prepare-netlify.mjs');
  assert.match(netlifyConfig, /\[build\][\s\S]*command = "npm run build"[\s\S]*publish = "dist"/);
  assert.doesNotMatch(netlifyConfig, /\[functions\]/);
  assert.equal(fs.existsSync(path.join(root, 'netlify/functions/coach.mjs')), false);
  assert.doesNotMatch(netlifyConfig, /publish = "\."/);
});
