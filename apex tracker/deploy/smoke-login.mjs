const response = await fetch('http://127.0.0.1:3000/api/admin/auth/login', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    account: process.env.ADMIN_ACCOUNT,
    password: process.env.ADMIN_PASSWORD
  })
})

const cookie = response.headers.get('set-cookie') ?? ''
const secureCookie = cookie.includes('HttpOnly') && cookie.includes('Secure') && cookie.includes('SameSite=Lax')

if (!response.ok || !secureCookie) {
  console.error(`LOGIN_SMOKE_FAILED status=${response.status} secureCookie=${secureCookie}`)
  process.exit(1)
}

console.log('LOGIN_SMOKE_OK')
