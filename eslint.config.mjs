import tsParser from '@typescript-eslint/parser';
import importPlugin from 'eslint-plugin-import';

const eslintConfig = [
  {
    ignores: ['**/dist/**', '**/node_modules/**', '.claude/**'],
  },
  {
    files: ['**/*.ts', '**/*.mts'],
    languageOptions: {
      parser: tsParser,
    },
    plugins: {
      import: importPlugin,
    },
    settings: {
      'import/resolver': { node: { extensions: ['.js', '.ts'] } },
      'import/core-modules': ['ferrydock/core'],
    },
    rules: {
      'no-console': ['error', { allow: ['warn', 'error', 'info'] }],
      'no-restricted-syntax': [
        'warn',
        {
          selector: 'SwitchStatement',
          message: "Switch statements are not allowed. Use match function instead from 'ts-pattern' package.",
        },
        {
          selector: "TSTypeAliasDeclaration[id.name='Args']",
          message: 'Args type name should follow the function name.',
        },
        {
          selector: "TSTypeAliasDeclaration[id.name='Options']",
          message: 'Options type name should follow the class name.',
        },
        {
          selector: 'TSInterfaceDeclaration',
          message: 'Use type instead of interface.',
        },
      ],
      'no-process-env': 'error',
      'import/no-extraneous-dependencies': 'error',
      'import/no-default-export': 'error',
      'space-before-blocks': 'error',
      'padding-line-between-statements': ['error', { blankLine: 'always', prev: '*', next: 'return' }, { blankLine: 'always', prev: '*', next: 'if' }, { blankLine: 'always', prev: 'if', next: '*' }],
      curly: 'error',
      'import/order': [
        'error',
        {
          groups: [
            ['builtin', 'external'],
            ['internal', 'parent', 'sibling', 'index', 'object', 'type'],
          ],
          'newlines-between': 'never',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
    },
  },
  {
    files: ['**/*.config.mts'],
    rules: { 'import/no-default-export': 'off' },
  },
];

export default eslintConfig;
