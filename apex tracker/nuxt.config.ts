export default defineNuxtConfig({
  compatibilityDate: '2026-08-07',
  devtools: { enabled: false },
  css: ['~/assets/styles/design-tokens.css', '~/assets/styles/main.css'],
  typescript: {
    strict: true,
    typeCheck: false
  },
  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      title: 'ApexTracker - Apex 地图轮换与好友战绩',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { charset: 'utf-8' },
        {
          name: 'description',
          content: '非官方、估算战绩、小范围好友查询的 Apex 地图轮换与战绩站。'
        },
        { name: 'theme-color', content: '#07090d' }
      ],
      link: [
        { rel: 'icon', href: '/assets/brand/favicon.ico?v=20260817' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/assets/brand/icon-32.png?v=20260817' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/assets/brand/icon-180.png?v=20260817' },
        { rel: 'manifest', href: '/assets/brand/site.webmanifest?v=20260817' }
      ]
    }
  }
})
