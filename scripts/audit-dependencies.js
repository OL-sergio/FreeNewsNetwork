const { spawnSync } = require('node:child_process');

const npmCli = process.env.npm_execpath;
if (!npmCli) {
  throw new Error('Run the dependency audit with npm run audit so npm_execpath is available.');
}

const env = { ...process.env };
delete env.npm_config_allow_scripts;
delete env.NPM_CONFIG_ALLOW_SCRIPTS;

const result = spawnSync(
  process.execPath,
  [npmCli, 'audit', '--audit-level=high'],
  { env, stdio: 'inherit' },
);

if (result.error) throw result.error;
process.exit(result.status === null ? 1 : result.status);
