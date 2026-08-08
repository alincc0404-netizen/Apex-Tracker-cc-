/**
 * pm2 常驻配置（Linux / Windows 通用）
 *
 *   pm2 start ecosystem.config.cjs
 *   pm2 save                 # 保存进程列表（配合 pm2 startup 开机自启）
 *   pm2 logs apex-tracker    # 查看日志
 *   pm2 restart apex-tracker
 *
 * 应用启动时自动加载项目根目录 .env（无需在此重复配置密钥）。
 */
module.exports = {
  apps: [
    {
      name: 'apex-tracker',
      script: '.output/server/index.mjs',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '400M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      }
    }
  ]
}
