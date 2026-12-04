const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync(new URL('../index.html', `file://${__filename}`), 'utf8');
const sw = fs.readFileSync(new URL('../sw.js', `file://${__filename}`), 'utf8');
const changelog = fs.readFileSync(new URL('../CHANGELOG.md', `file://${__filename}`), 'utf8');
const briefing = fs.readFileSync(new URL('../BRIEFING-CODEX.md', `file://${__filename}`), 'utf8');
const packageJson = JSON.parse(fs.readFileSync(new URL('../package.json', `file://${__filename}`), 'utf8'));
const packageLock = JSON.parse(fs.readFileSync(new URL('../package-lock.json', `file://${__filename}`), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(new URL('../manifest.json', `file://${__filename}`), 'utf8'));

test('shows one app version and uses it for the service-worker cache', () => {
  const match = html.match(/var APP_VERSION="([^"]+)"/);
  assert.ok(match, 'APP_VERSION fehlt');
  const version = match[1];
  assert.match(html, /data-settings-page="about"/, 'Über Satzkraft fehlt in den Einstellungen');
  assert.match(html, /data-settings-page="versions"/, 'Versionsübersicht fehlt unter Über Satzkraft');
  assert.match(html, /App-Version v'\+esc\(APP_VERSION\)/, 'Die Einstellungen müssen die zentrale App-Version verwenden');
  assert.match(html, /function showVersionInfo\(\)/);
  assert.match(html, /function versionHistoryHtml\(\)/);
  assert.match(html, /Aktuelle App-Version/);
  const documentedVersions = [...changelog.matchAll(/^## \[(\d+\.\d+\.\d+)\]/gm)].map(item => item[1]);
  for (const documentedVersion of documentedVersions) {
    assert.ok(html.includes(`version:"v${documentedVersion}"`), `v${documentedVersion} fehlt in der App-Historie`);
  }
  assert.doesNotMatch(html, /Aktuelle Testfassung|noch nicht veröffentlichten Testfassung/);
  assert.match(html, /version:"Vor v0\.14\.1"/);
  assert.doesNotMatch(html, /<h1>Programme<\/h1>[^\n]*<span class="appversion"/);
  assert.match(html, /Entwickelt von Christian Woyack/);
  assert.match(html, /<title>Satzkraft · Berlin Neon<\/title>/);
  assert.doesNotMatch(html, /Satzkraft · Berlin Neon · Vorschau/);
  assert.ok(sw.includes(`satzkraft-v${version}`), 'Cache-Version stimmt nicht mit APP_VERSION überein');
  assert.ok(changelog.includes(`## [${version}]`), 'Aktuelle Version fehlt in CHANGELOG.md');
  assert.ok(briefing.includes(`v${version}`), 'Aktuelle Version fehlt in BRIEFING-CODEX.md');
  assert.equal(packageJson.version, version, 'package.json ist nicht auf der App-Version');
  assert.equal(packageLock.version, version, 'package-lock.json ist nicht auf der App-Version');
  assert.equal(packageLock.packages[''].version, version, 'Lockfile-Wurzel ist nicht auf der App-Version');
  assert.equal(manifest.name, 'Satzkraft');
  assert.equal(manifest.short_name, 'Satzkraft');
  assert.match(html, /apple-mobile-web-app-title" content="Satzkraft"/);
});
