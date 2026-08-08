import eslint from '@eslint/js'
import vue from 'eslint-plugin-vue'
import vueParser from 'vue-eslint-parser'
import tseslint from 'typescript-eslint'

const nuxtGlobals = {
  $fetch: 'readonly',
  computed: 'readonly',
  defineEventHandler: 'readonly',
  defineNuxtConfig: 'readonly',
  definePageMeta: 'readonly',
  defineProps: 'readonly',
  defineEmits: 'readonly',
  navigateTo: 'readonly',
  ref: 'readonly',
  useFetch: 'readonly',
  useRoute: 'readonly',
  useRouter: 'readonly',
  useRuntimeConfig: 'readonly',
  watch: 'readonly',
  watchEffect: 'readonly',
  withDefaults: 'readonly'
}

export default tseslint.config(
  { ignores: ['node_modules/**', '.nuxt/**', '.output/**', 'data/**', 'public/**', 'production-snapshot/**'] },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  ...vue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: tseslint.parser,
        ecmaVersion: 'latest',
        sourceType: 'module'
      }
    }
  },
  {
    files: ['**/*.{js,mjs,cjs,ts,vue}'],
    languageOptions: {
      globals: {
        ...nuxtGlobals,
        console: 'readonly',
        document: 'readonly',
        window: 'readonly',
        Image: 'readonly'
      }
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-useless-assignment': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      'no-unused-vars': 'off',
      'no-undef': 'off',
      'no-useless-assignment': 'off',
      'vue/multi-word-component-names': 'off',
      'vue/no-unused-vars': 'off',
      'vue/no-use-v-if-with-v-for': 'off',
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/require-default-prop': 'off',
      'vue/html-self-closing': 'off',
      'vue/attributes-order': 'off'
    }
  }
)
