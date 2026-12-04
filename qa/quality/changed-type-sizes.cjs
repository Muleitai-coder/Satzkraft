const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');

// Runs inside WebKit. CSSOM handles multiline rules, media queries and shorthands.
function literalSizes(css) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  const found = [];
  function visit(rules, context) {
    for (const rule of rules) {
      if (rule.selectorText && rule.style) {
        // A shorthand containing var() can leave its computed longhands empty in CSSOM.
        const longhand = rule.style.getPropertyValue('font-size');
        const seen = new Set();
        function record(value, source) {
          // In a font shorthand the slash starts the line height, including via an alias.
          if (!longhand) value = value.split('/')[0];
          const lengths = value.match(/(?:\d*\.)?\d+(?:px|rem|pt)\b/gi);
          if (lengths) found.push([...context, rule.selectorText, ...source, lengths.join(' ')].join(' · '));
          // A local alias (even a chain of aliases) is still a component-specific size.
          for (const match of value.matchAll(/var\(\s*(--[\w-]+)/g)) {
            const name = match[1];
            if (seen.has(name)) continue;
            seen.add(name);
            const local = rule.style.getPropertyValue(name);
            if (local) record(local, [...source, name]);
          }
        }
        record(longhand || rule.style.getPropertyValue('font'), []);
      }
      if (rule.cssRules) {
        if (rule.type === CSSRule.MEDIA_RULE && rule.conditionText === 'print') continue;
        visit(rule.cssRules, [...context, rule.conditionText || rule.selectorText || rule.name || '']);
      }
    }
  }
  visit(sheet.cssRules, []);
  return found;
}

async function newLiteralSizes(page, base) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  const commit = git('rev-parse', '--verify', '--end-of-options', base + '^{commit}').trim();
  const listed = output => output.split('\0').filter(Boolean);
  const tracked = new Set(listed(git('ls-tree', '-rz', '--name-only', commit, '--', 'src/styles')));
  const changed = listed(git('diff', '--name-only', '-z', commit, '--', 'src/styles'));
  const added = listed(git('ls-files', '--others', '--exclude-standard', '-z', '--', 'src/styles'));
  const findings = [];
  for (const file of new Set([...changed, ...added])) {
    const fullPath = path.join(root, file);
    if (!file.endsWith('.css') || file === 'src/styles/tokens.css' || !fs.existsSync(fullPath)) continue;
    const before = tracked.has(file) ? git('show', commit + ':' + file) : '';
    const previous = await page.evaluate(literalSizes, before);
    const current = await page.evaluate(literalSizes, fs.readFileSync(fullPath, 'utf8'));
    for (const key of current) {
      const index = previous.indexOf(key);
      if (index >= 0) previous.splice(index, 1);
      else findings.push(file + ' · ' + key);
    }
  }
  return findings;
}
module.exports = { literalSizes, newLiteralSizes };
