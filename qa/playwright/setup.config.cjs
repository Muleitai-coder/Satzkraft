const base = require('./playwright.config.cjs');
const path = require('node:path');
module.exports = {
  ...base,
  testMatch: ['setup.spec.js'],
  outputDir: path.join(__dirname, 'setup-results'),
  reporter: [['list']],
};
