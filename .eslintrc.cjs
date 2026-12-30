module.exports = {
  root: true,
  env: { browser: true, es2022: true },
  extends: ['eslint:recommended', 'plugin:react/recommended', 'plugin:react/jsx-runtime', 'plugin:react-hooks/recommended'],
  ignorePatterns: ['dist'],
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  settings: { react: { version: '18.2' } },
  rules: { 'react/prop-types': 'off', 'no-unused-vars': ['error', { ignoreRestSiblings: true }] },
  overrides: [{ files: ['tests/**', '*.config.js', '*.cjs'], env: { node: true } }],
};
