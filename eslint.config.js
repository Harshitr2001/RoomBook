import nextVitals from 'eslint-config-next/core-web-vitals'

const config = [
  { ignores: ['.next/**', 'node_modules/**', 'public/**'] },
  ...nextVitals,
  {
    rules: {
      'no-unused-vars': 'error',
      'no-console': ['error', { allow: ['error', 'warn'] }],
    },
  },
  {
    files: ['scripts/**', 'server/email.js'],
    rules: { 'no-console': 'off' },
  },
]

export default config
