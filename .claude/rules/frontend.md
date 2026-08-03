---
paths:
  - "apps/web/**/*.{ts,vue,css}"
  - "packages/ui/**/*.{ts,vue,css}"
---

# 前端规则

- 使用 Nuxt 4、Vue 3、TypeScript strict。
- 页面只读取标准 DTO/Repository，不读取 Provider JSON。
- 颜色、间距、边框、阴影和字体全部使用 Token。
- 复用 `TechPanel`、状态组件、表格和筛选组件。
- ECharts 图表不得使用静态截图替代。
- 缺失值为 `--`；估算值明确标记。
- 移动端不得把桌面页面整体缩小，宽表格转换为卡片或受控滚动。
- 黄金案例只用于视觉层级，不复制官方 Logo 或把图片作为背景。
