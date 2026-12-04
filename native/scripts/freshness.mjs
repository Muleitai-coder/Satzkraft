import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { root, readApplication } from '../../scripts/lib/sources.mjs';

export const publicFiles = ['vendor/jspdf.umd.min.js', 'vendor/LICENSE-jsPDF.txt', 'fonts/hanken-grotesk-pdf.ttf', 'fonts/OFL-Hanken-Grotesk.txt', 'icon-192.png', 'icon-512.png', 'uebungen.json', 'js/progression.js',
  'fonts/hanken-grotesk-latin.woff2', 'fonts/jetbrains-mono-latin.woff2',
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
  'programme/gym-ganzkoerper-beginner.json', 'programme/gym-ganzkoerper-fortgeschritten.json',
  'programme/calisthenics-einstieg.json', 'programme/hybrid-gym-calisthenics.json'];
const digest = data => createHash('sha256').update(data).digest('hex');
export async function sourceFingerprint() {
  const { sources } = await readApplication();
  const files = [...sources.keys(), 'src/sources.json', 'scripts/lib/sources.mjs',
    'native/scripts/build.mjs', 'native/scripts/adapt.mjs', 'native/scripts/freshness.mjs',
    'native/src/overrides.js', 'native/src/bridge.mjs', 'native/src/storage.mjs', 'native/src/navigation.mjs', 'native/src/native.css',
    'native/package-lock.json', 'package-lock.json', 'scripts/prepare-pdf-assets.mjs', 'native/capacitor.config.json', ...publicFiles];
  const hash = createHash('sha256');
  for (const path of files.sort()) hash.update(path + '\0').update(await readFile(join(root, path))).update('\0');
  return hash.digest('hex');
}
export async function artifactHashes(directory) {
  const files = {};
  async function visit(path) {
    for (const entry of (await readdir(path, { withFileTypes: true })).sort((a,b) => a.name.localeCompare(b.name))) {
      const full = join(path, entry.name);
      if (entry.isSymbolicLink()) throw new Error('Symbolic link in native package');
      if (entry.isDirectory()) await visit(full);
      else if (entry.name !== 'build-info.json') files[relative(directory, full)] = digest(await readFile(full));
    }
  }
  await visit(directory);
  return files;
}
export async function checkArtifact(directory, expectedFingerprint = null) {
  try {
    const info = JSON.parse(await readFile(join(directory, 'build-info.json'), 'utf8'));
    if (info.version !== 1 || info.source !== (expectedFingerprint || await sourceFingerprint())) return false;
    if (!info.files || !Object.keys(info.files).length) return false;
    const actual = await artifactHashes(directory);
    // cap sync adds empty Cordova compatibility files after the shared web build.
    const platformFiles = new Set(['cordova.js', 'cordova_plugins.js']);
    for (const path of platformFiles) if (actual[path] && actual[path] !== digest('')) return false;
    const actualPaths = Object.keys(actual).filter(path => !platformFiles.has(path)).sort();
    if (JSON.stringify(actualPaths) !== JSON.stringify(Object.keys(info.files).filter(path => !platformFiles.has(path)).sort())) return false;
    for (const [path, hash] of Object.entries(info.files)) {
      if (path.includes('..') || path.startsWith('/') || digest(await readFile(join(directory, path))) !== hash) return false;
    }
    return true;
  } catch { return false; }
}
