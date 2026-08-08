export default defineNuxtConfig({
  compatibilityDate: '2026-08-07',
  devtools: { enabled: false },
  css: ['~/assets/styles/main.css'],
  typescript: {
    strict: true,
    typeCheck: false
  },
  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      title: 'ApexTracker',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { charset: 'utf-8' }
      ]
    }
  }
})
