const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createRequire } = require('node:module');

const root = path.resolve(__dirname, '..');
const frontendRequire = createRequire(path.join(root, 'frontend', 'package.json'));
const ejs = frontendRequire('ejs');
const javascriptRoots = [
  'backend/server.js',
  'backend/src',
  'backend/test',
  'backend/scripts',
  'frontend/app.js',
  'frontend/src',
  'frontend/public/js',
  'frontend/test',
  'scripts',
];
const templateRoot = path.join(root, 'frontend', 'views');
const loginTemplate = path.join(templateRoot, 'authentication', 'login.ejs');
const javascriptFiles = [];
const templateFiles = [];

function collectFiles(directory, extension, output) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      collectFiles(fullPath, extension, output);
    } else if (entry.isFile() && fullPath.endsWith(extension)) {
      output.push(fullPath);
    }
  }
}

for (const relativePath of javascriptRoots) {
  const fullPath = path.join(root, relativePath);
  if (fullPath.endsWith('.js')) javascriptFiles.push(fullPath);
  else if (fs.existsSync(fullPath)) collectFiles(fullPath, '.js', javascriptFiles);
}
collectFiles(templateRoot, '.ejs', templateFiles);

for (const file of javascriptFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}

for (const file of templateFiles) {
  ejs.compile(fs.readFileSync(file, 'utf8'), { filename: file });
}

const loginHtml = ejs.render(fs.readFileSync(loginTemplate, 'utf8'), {
  email: 'reader@example.com',
  loginAttemptsRemaining: 3,
  loginError: '',
  loginLockoutMs: 0,
  message: '',
  name: '',
  registerError: '',
  registrationNotice: '',
  showSignUp: false,
}, { filename: loginTemplate });
if (!loginHtml.includes('id="login-lockout"') || !loginHtml.includes('id="login-submit"')) {
  throw new Error('Login template did not render the expected sign-in controls.');
}

console.log(`Validated ${javascriptFiles.length} JavaScript files and ${templateFiles.length} EJS templates.`);
