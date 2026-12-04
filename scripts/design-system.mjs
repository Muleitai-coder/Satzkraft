import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const specPath = resolve(root, 'docs/design/design-tokens.json');
const targetPath = resolve(root, 'src/styles/tokens.css');
const requiredRoles = ['pageTitle', 'sectionTitle', 'itemTitle', 'body', 'input', 'button', 'secondary', 'metadata', 'navigation', 'measurement', 'compactMeasurement'];
const tokenName = /^--[a-z][a-z0-9-]*$/;

function positive(value, label) {
  assert.ok(Number.isFinite(value) && value > 0, `${label} must be a positive finite number`);
  return value;
}
function cssValue(value, label) {
  assert.ok(typeof value === 'string' && value.length && !/[;{}\r\n]/.test(value), `${label} must be one CSS value`);
  return value;
}
function reference(spec, value) {
  assert.match(value, /^\{[a-zA-Z0-9_.-]+\}$/, 'Color roles must reference one runtime token');
  const resolved = value.slice(1, -1).split('.').reduce((current, key) => {
    assert.ok(current && Object.hasOwn(current, key), `Unknown design token reference: ${value}`);
    return current[key];
  }, spec);
  return cssValue(resolved, value);
}

// These pairs match the small-text contracts in accessibility-contrast.test.cjs.
// For tinted controls, composite the surface over its actual card before measuring.
function validateSemanticContrast(rootTokens, lightTokens) {
  function rgb(value, label) {
    assert.ok(typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value),
      `Design contrast: ${label} must be a solid six-digit sRGB hex color; received ${String(value)}`);
    return [1, 3, 5].map(offset => parseInt(value.slice(offset, offset + 2), 16));
  }
  function luminance(rgbChannels) {
    const channels = rgbChannels.map(channel => channel / 255);
    const linear = channels.map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  }
  const dark = Object.fromEntries(rootTokens);
  const light = { ...dark, ...Object.fromEntries(lightTokens) };
  for (const [theme, tokens] of [['dark', dark], ['light', light]]) {
    function check(foreground, background, minimum = 4.5, tint) {
      let surface = rgb(tokens[background], background);
      if (tint) {
        const match = /^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$/.exec(tokens[tint]);
        assert.ok(match, `Invalid surface tint: ${tint}`);
        const [r, g, b, alpha] = match.slice(1).map(Number);
        assert.ok(alpha >= 0 && alpha <= 1 && [r, g, b].every(channel => channel <= 255));
        surface = [r, g, b].map((channel, i) => channel * alpha + surface[i] * (1 - alpha));
      }
      const first = luminance(rgb(tokens[foreground], foreground));
      const second = luminance(surface);
      const ratio = (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
      assert.ok(ratio >= minimum,
        `Design contrast: ${theme} ${foreground} (${tokens[foreground]}) on ${tint ? tint + ' over ' : ''}${background} (${tokens[background]}) is ${ratio.toFixed(4)}:1; requires at least ${minimum}:1.`);
    }
    for (const foreground of ['--muted', '--faint']) {
      for (const background of ['--bg', '--panel', '--panel2', '--up']) check(foreground, background);
    }
    check('--onacc', '--accfill');
    check('--acc', '--panel');
    check('--accent-mark', '--panel');
    check('--accent-mark', '--up', 3);
    check('--acc', '--panel', 4.5, '--accg');
    for (const foreground of ['--kraft', '--hyp', '--skill', '--core', '--orange', '--danger']) {
      check(foreground, theme === 'dark' ? '--panel2' : '--panel');
      check(foreground, '--panel', 4.5, foreground + 'g');
    }
  }
}

// Pure output: no browser JSON request and no modification of legacy selectors.
export function renderDesignTokens(spec) {
  assert.ok(spec && typeof spec === 'object', 'Design specification must be an object');
  assert.match(spec.version, /^\d+\.\d+(?:\.\d+)?$/, 'Design version must be numeric');
  const base = positive(spec.typography.basePx, 'typography.basePx');
  const rem = value => `${Number((value / base).toFixed(6))}rem`;
  const px = (value, label) => `${positive(value, label)}px`;
  const rootTokens = new Map();
  const lightTokens = new Map();
  function add(target, key, value) {
    assert.match(key, tokenName, `Invalid CSS token name: ${key}`);
    assert.ok(!target.has(key), `Duplicate CSS token: ${key}`);
    target.set(key, cssValue(value, key));
  }
  for (const [key, value] of Object.entries(spec.runtime.root)) add(rootTokens, key, value);
  for (const [key, value] of Object.entries(spec.runtime.light)) add(lightTokens, key, value);
  for (const group of ['identity', 'dark', 'light']) {
    for (const value of Object.values(spec.colors[group])) reference(spec, value);
  }

  validateSemanticContrast(rootTokens, lightTokens);

  const typography = spec.typography;
  for (const [family, token] of [['ui', '--font'], ['measurement', '--mono']]) {
    const name = cssValue(typography.families[family], `font family ${family}`);
    assert.ok(!/["']/.test(name), 'Font family names must not contain quotes');
    add(rootTokens, token, `'${name}',${cssValue(typography.fallbacks[family], `font fallback ${family}`)}`);
  }
  const layout = spec.layout;
  const grid = positive(layout.gridPx, 'layout.gridPx');
  for (const space of layout.spacePx) {
    positive(space, 'layout.spacePx');
    assert.ok(Number.isInteger(space / grid), 'Spacing must use the base grid');
    add(rootTokens, `--space-${space / grid}`, `${space}px`);
  }
  for (const [name, value] of Object.entries(layout.radiusPx)) add(rootTokens, `--radius-${name}`, px(value, `radius ${name}`));
  add(rootTokens, '--touch-target', px(layout.touchTargetPx, 'touch target'));
  add(rootTokens, '--touch-native', px(layout.nativeTouchTargetPx, 'native touch target'));
  add(rootTokens, '--appnav-height', px(layout.navigationHeightPx, 'navigation height'));
  add(rootTokens, '--page-max-width', px(layout.pageMaxWidthPx, 'page max width'));
  add(rootTokens, '--page-top', `calc(env(safe-area-inset-top) + ${px(layout.pageTopPx, 'page top')})`);
  add(rootTokens, '--page-left', `max(${px(layout.pageGutterMinPx, 'page gutter')},env(safe-area-inset-left))`);
  add(rootTokens, '--page-right', `max(${px(layout.pageGutterMinPx, 'page gutter')},env(safe-area-inset-right))`);
  add(rootTokens, '--line-width', px(layout.linePx, 'line width'));
  add(rootTokens, '--brand-logo-width', px(spec.brand.standardWidthPx, 'logo width'));
  add(rootTokens, '--brand-logo-min-width', px(spec.brand.minimumWidthPx, 'minimum logo width'));
  add(rootTokens, '--brand-logo-clear-space', px(spec.brand.standardClearSpacePx, 'logo clear space'));
  add(rootTokens, '--brand-symbol-min-height', px(spec.brand.symbolMinimumHeightPx, 'minimum symbol height'));
  add(rootTokens, '--focus-width', px(spec.interaction.focusOutlinePx, 'focus outline'));
  add(rootTokens, '--focus-offset', px(spec.interaction.focusOffsetPx, 'focus offset'));
  add(rootTokens, '--motion-fast', `${positive(spec.interaction.transitionMs[0], 'fast transition')}ms`);
  add(rootTokens, '--motion-standard', `${positive(spec.interaction.transitionMs[1], 'standard transition')}ms`);

  for (const name of requiredRoles) assert.ok(Object.hasOwn(typography.roles, name), `Missing typography role: ${name}`);
  for (const [name, role] of Object.entries(typography.roles)) {
    const key = `--type-${name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`;
    const size = positive(role.sizePx, `${name} size`);
    const line = positive(role.lineHeightPx, `${name} line height`);
    assert.ok(line >= size, `${name}: line height must fit its text`);
    assert.ok(Number.isInteger(role.weight) && role.weight >= 100 && role.weight <= 900, `${name}: invalid font weight`);
    assert.ok(['ui', 'measurement'].includes(role.family), `${name}: unknown font family`);
    const tracking = role.letterSpacingEm ?? 0;
    assert.ok(Number.isFinite(tracking) && tracking >= -0.04 && tracking <= 0.2, `${name}: invalid tracking`);
    add(rootTokens, `${key}-size`, rem(size));
    add(rootTokens, `${key}-line`, rem(line));
    add(rootTokens, `${key}-weight`, String(role.weight));
    add(rootTokens, `${key}-tracking`, `${tracking}em`);
    add(rootTokens, `${key}-font`, role.family === 'measurement' ? 'var(--mono)' : 'var(--font)');
    add(rootTokens, key, `var(${key}-weight) var(${key}-size)/var(${key}-line) var(${key}-font)`);
  }
  const block = (selector, tokens) => `${selector}{\n${[...tokens].map(([key, value]) => ` ${key}:${value};`).join('\n')}\n}\n`;
  return `/* Generated from docs/design/design-tokens.json — handbook ${spec.version}.\n * Edit the specification, then run npm run build:design. Do not edit this file.\n * Existing token names stay compatible; new type roles are opt-in. */\n${block(':root', rootTokens)}${block('html[data-theme="light"]', lightTokens)}`;
}

export async function buildDesignSystem({ check = false } = {}) {
  const spec = JSON.parse(await readFile(specPath, 'utf8'));
  const css = renderDesignTokens(spec);
  if (check) {
    const actual = await readFile(targetPath, 'utf8');
    if (actual !== css) throw new Error('src/styles/tokens.css differs from the design specification. Run npm run build:design and include the generated file.');
  } else {
    await writeFile(targetPath, css);
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildDesignSystem({ check: process.argv.includes('--check') });
  console.log(process.argv.includes('--check') ? 'Design tokens match the specification.' : 'Design tokens generated from the specification.');
}
