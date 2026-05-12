// PM2 ecosystem file for Hermes AI Agent
// Usage:
//   pm2 start ecosystem.config.js
//   pm2 save
//   pm2 startup   (then run the command PM2 prints)
//
// Docs: https://pm2.keymetrics.io/docs/usage/application-declaration/

module.exports = {
  apps: [
    {
      name: 'hermes',
      script: './index.js',           // change if your entry file has a different name
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,                   // do NOT watch in production
      max_memory_restart: '500M',     // restart if it balloons past 500MB
      min_uptime: '10s',              // must stay up 10s to count as "started"
      max_restarts: 10,               // if it crashes 10x in a row, stop trying
      restart_delay: 3000,            // wait 3s between restarts

      // Load .env automatically
      env_file: '.env',

      // Defaults (overridden by .env)
      env: {
        NODE_ENV: 'production',
        LOG_LEVEL: 'info'
      },

      // Log files (view with: pm2 logs hermes)
      out_file: './logs/hermes-out.log',
      error_file: './logs/hermes-err.log',
      merge_logs: true,
      time: true                       // prefix every log line with a timestamp
    }
  ]
};
