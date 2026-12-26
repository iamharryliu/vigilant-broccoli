const path = require('path');

const WORKSPACE_ROOT = path.resolve(__dirname, '../../..');
const NODE_INTERPRETER =
  process.env.NODE_INTERPRETER || '/opt/homebrew/bin/node';
const PORT = 1341;

const GH_AUTH_ENV_VAR = 'GITHUB_TOKEN';
const scrubbedEnv = { ...process.env };
delete scrubbedEnv[GH_AUTH_ENV_VAR];

module.exports = {
  apps: [
    {
      name: 'chat',
      script: path.join(WORKSPACE_ROOT, 'node_modules/next/dist/bin/next'),
      args: `start --port ${PORT} --hostname 127.0.0.1`,
      cwd: __dirname,
      exec_mode: 'fork',
      interpreter: NODE_INTERPRETER,
      env: {
        NODE_ENV: 'production',
        PORT,
        // Setting this turns on the add_task tools, so only this local
        // instance can write to the owner's tasks.
        VB_EXPRESS_URL: 'https://staging-vb-express.fly.dev',
        TASKS_OWNER_EMAIL: 'harryliu1995@gmail.com',
        // Hearth home that add_home_item uses unless a request names another.
        HEARTH_DEFAULT_HOME: '238 Galloway Rd',
        ...scrubbedEnv,
      },
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      time: true,
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    },
  ],
};
