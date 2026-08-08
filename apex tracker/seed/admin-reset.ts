/**
 * seed/admin-reset.ts —— 重置管理员密码（CLI）。
 * 用法：npm run admin:reset
 * 密码取 ADMIN_PASSWORD 环境变量（.env），未设置时默认 admin123。
 */
import { db } from '../server/db'
import { createAdmin } from '../server/db/admin'
import { hashPassword } from '../server/utils/password'

const account = process.env.ADMIN_ACCOUNT || 'admin'
const pw = process.env.ADMIN_PASSWORD || 'admin123'

db.prepare(`DELETE FROM admin_users`).run()
createAdmin(account, hashPassword(pw))
console.log(`[admin:reset] 已重置管理员账号：${account} / ${pw}`)
console.log('提示：如需自定义密码，请在 .env 中设置 ADMIN_PASSWORD 后重跑本命令。')
