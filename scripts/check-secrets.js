const { execFileSync } = require('node:child_process');
const fs = require('node:fs');

const trackedFiles = execFileSync('git', [
  'ls-files',
  '-z',
  '--cached',
  '--others',
  '--exclude-standard',
], {
  encoding: 'utf8',
}).split('\0').filter(Boolean);
const envFile = /(^|\/)\.env(?:\.[^/]*)?$/i;
const allowedEnvExample = /\.env\.example$/i;
const pemMarker = /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/;
const credentialName = '(?:[A-Z][A-Z0-9_]*(?:SECRET|TOKEN|API_KEY|PRIVATE_KEY|ACCESS_KEY|PASSWORD|PASSWD|CREDENTIALS?)[A-Z0-9_]*|(?:DATABASE|REDIS|MONGO|MYSQL|POSTGRES)_URL|AUTHORIZATION)';
const credentialAssignment = new RegExp(
  `\\b(${credentialName})["']?\\s*[:=]\\s*(['"]?)([^\\s'"\\x60,;]+)`,
  'gi',
);
const placeholder = /^(?:|undefined|null|your[-_ ]|change[-_ ]|replace[-_ ]|<|test(?:[-_ ]only)?(?:[-_ ]|$)|example(?:[-_ ]|$)|process\.env(?:\.|\[)|\$\{)/i;
const findings = [];
let scannedFileCount = 0;

for (const relativePath of trackedFiles) {
  if (!fs.existsSync(relativePath)) continue;
  scannedFileCount += 1;
  if (envFile.test(relativePath) && !allowedEnvExample.test(relativePath)) {
    findings.push(`${relativePath}: tracked environment files are not allowed`);
    continue;
  }

  const source = fs.readFileSync(relativePath, 'utf8');
  if (pemMarker.test(source)) findings.push(`${relativePath}: private-key material detected`);

  const lines = source.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    credentialAssignment.lastIndex = 0;
    let match;
    while ((match = credentialAssignment.exec(lines[index]))) {
      if (!placeholder.test(match[3])) {
        findings.push(`${relativePath}:${index + 1}: non-placeholder ${match[1]} assignment detected`);
      }
    }
  }
}

if (findings.length) {
  console.error(`Secret scan failed:\n${findings.join('\n')}`);
  process.exit(1);
}

console.log(`Secret scan passed for ${scannedFileCount} existing tracked and untracked files.`);
