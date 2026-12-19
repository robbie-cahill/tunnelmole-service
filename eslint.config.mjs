// @ts-check
import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import sonarjs from 'eslint-plugin-sonarjs';
import promise from 'eslint-plugin-promise';
import eslintComments from '@eslint-community/eslint-plugin-eslint-comments';
import globals from 'globals';

const MAX_COMPLEXITY = 10;
const MAX_COGNITIVE_COMPLEXITY = 15;
const MAX_PARAMS = 5;
const MAX_FUNCTION_LINES = 50;
const MAX_FILE_LINES = 800;
const MAX_DEPTH = 3;
const MAX_NESTED_CALLBACKS = 3;

export default defineConfig(
    {
        ignores: [
            'dist/**',
            'build/**',
            'coverage/**',
            'node_modules/**',
            '*.config.{js,mjs,cjs}',
            'jest.config.ts',
            'logs/**',
            'artifacts/**',
        ],
    },

    eslint.configs.recommended,
    tseslint.configs.strictTypeChecked,
    tseslint.configs.stylisticTypeChecked,

    {
        files: ['**/*.{ts,tsx,mts,cts}'],
        languageOptions: {
            parserOptions: {
                // Strict type-aware linting without changing the legacy build tsconfig,
                // which also compiles symlinked tunnelmole-service sources.
                project: './tsconfig.eslint.json',
                tsconfigRootDir: import.meta.dirname,
            },
            globals: { ...globals.node, ...globals.browser },
        },
        linterOptions: {
            reportUnusedDisableDirectives: 'error',
        },
        plugins: {
            sonarjs,
            promise,
            '@eslint-community/eslint-comments': eslintComments,
        },
        rules: {
            // Complexity & size
            complexity: ['error', { max: MAX_COMPLEXITY }],
            'sonarjs/cognitive-complexity': ['error', MAX_COGNITIVE_COMPLEXITY],
            'max-depth': ['error', MAX_DEPTH],
            'max-nested-callbacks': ['error', MAX_NESTED_CALLBACKS],
            '@typescript-eslint/max-params': ['error', { max: MAX_PARAMS, countVoidThis: false }],
            'max-lines-per-function': [
                'error',
                {
                    max: MAX_FUNCTION_LINES,
                    skipBlankLines: true,
                    skipComments: true,
                    IIFEs: true,
                },
            ],
            'max-lines': [
                'error',
                { max: MAX_FILE_LINES, skipBlankLines: true, skipComments: true },
            ],

            // Prefer const / modern syntax
            'prefer-const': ['error', { destructuring: 'all' }],
            'no-var': 'error',
            'object-shorthand': ['error', 'always'],
            'prefer-template': 'error',
            'prefer-arrow-callback': 'error',
            'prefer-rest-params': 'error',
            'prefer-spread': 'error',

            // TypeScript safety / idioms
            '@typescript-eslint/prefer-nullish-coalescing': [
                'error',
                { ignoreConditionalTests: false, ignoreMixedLogicalExpressions: false },
            ],
            '@typescript-eslint/prefer-optional-chain': 'error',
            '@typescript-eslint/switch-exhaustiveness-check': [
                'error',
                {
                    considerDefaultExhaustiveForUnions: false,
                    requireDefaultForNonUnion: true,
                    allowDefaultCaseForExhaustiveSwitch: true,
                },
            ],
            '@typescript-eslint/no-explicit-any': 'error',
            '@typescript-eslint/no-non-null-assertion': 'error',
            '@typescript-eslint/consistent-type-assertions': [
                'error',
                { assertionStyle: 'as', objectLiteralTypeAssertions: 'never' },
            ],
            '@typescript-eslint/explicit-function-return-type': [
                'error',
                { allowExpressions: true, allowTypedFunctionExpressions: true },
            ],
            '@typescript-eslint/explicit-module-boundary-types': 'error',
            '@typescript-eslint/ban-ts-comment': [
                'error',
                {
                    'ts-expect-error': 'allow-with-description',
                    'ts-ignore': true,
                    'ts-nocheck': true,
                    minimumDescriptionLength: 10,
                },
            ],
            '@typescript-eslint/no-unused-vars': [
                'error',
                {
                    argsIgnorePattern: '^_',
                    varsIgnorePattern: '^_',
                    caughtErrorsIgnorePattern: '^_',
                },
            ],
            // Runtime data (JSON, filesystem, HTTP) is not reflected in static
            // types, so guards that look redundant are intentional at boundaries.
            '@typescript-eslint/no-unnecessary-condition': 'off',
            '@typescript-eslint/restrict-template-expressions': [
                'error',
                { allowNumber: true, allowBoolean: true, allowNullish: true },
            ],

            // Async / Promises
            'promise/prefer-await-to-then': ['error', { strict: true }],
            // Express/React/EventEmitter/chokidar are all callback APIs; disabling
            // this rule is the only practical option for those integration points.
            'promise/prefer-await-to-callbacks': 'off',
            'promise/no-nesting': 'error',
            'promise/no-return-wrap': 'error',
            '@typescript-eslint/promise-function-async': 'error',
            '@typescript-eslint/no-floating-promises': 'error',
            '@typescript-eslint/no-misused-promises': 'error',
            '@typescript-eslint/await-thenable': 'error',
            'require-await': 'off',
            '@typescript-eslint/require-await': 'error',
            '@typescript-eslint/return-await': ['error', 'always'],
            'no-async-promise-executor': 'error',
            'no-await-in-loop': 'warn',

            // Anti-patterns
            eqeqeq: ['error', 'always'],
            'no-eval': 'error',
            'no-implied-eval': 'off',
            '@typescript-eslint/no-implied-eval': 'error',
            'no-new-func': 'error',
            // Express request/response objects and the engine's mutable draft
            // objects are intentionally mutated in place.
            'no-param-reassign': [
                'error',
                {
                    props: true,
                    ignorePropertyModificationsFor: [
                        'draft',
                        'req',
                        'res',
                        'request',
                        'response',
                        'error',
                        'part',
                        'info',
                        'acc',
                        'tokens',
                        'event',
                        'ctx',
                        'progress',
                        'state',
                        'logTimers',
                    ],
                },
            ],
            'no-nested-ternary': 'error',
            'no-else-return': ['error', { allowElseIf: false }],
            'no-lonely-if': 'error',
            'no-useless-return': 'error',
            'no-console': ['warn', { allow: ['warn', 'error'] }],
            'no-throw-literal': 'off',
            '@typescript-eslint/only-throw-error': 'error',
            'no-shadow': 'off',
            '@typescript-eslint/no-shadow': 'error',
            'no-restricted-syntax': [
                'error',
                {
                    selector: 'ForInStatement',
                    message: 'Use for...of with Object.keys/entries instead.',
                },
                { selector: 'LabeledStatement', message: 'Labels are a form of GOTO.' },
                { selector: 'WithStatement', message: '`with` is disallowed.' },
            ],
            'sonarjs/no-identical-functions': 'error',
            'sonarjs/no-duplicate-string': ['error', { threshold: 3 }],
            'sonarjs/no-collapsible-if': 'error',
            'sonarjs/prefer-immediate-return': 'error',
            'sonarjs/no-redundant-jump': 'error',
            'sonarjs/no-commented-code': 'error',

            // Stop AI from silencing the linter
            '@eslint-community/eslint-comments/no-unlimited-disable': 'error',
            '@eslint-community/eslint-comments/no-unused-disable': 'error',
            '@eslint-community/eslint-comments/disable-enable-pair': 'error',
            '@eslint-community/eslint-comments/require-description': 'error',
            '@eslint-community/eslint-comments/no-restricted-disable': [
                'error',
                'complexity',
                'max-lines',
                'max-lines-per-function',
                '@typescript-eslint/max-params',
                '@typescript-eslint/no-explicit-any',
                '@typescript-eslint/no-magic-numbers',
                'sonarjs/cognitive-complexity',
            ],

            // No magic numbers
            'no-magic-numbers': 'off',
            '@typescript-eslint/no-magic-numbers': [
                'error',
                {
                    // Common protocol values, time units and UI sizes are allowed;
                    // unusual literals should still become named constants.
                    ignore: [
                        -20000, -8, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 17, 20, 24, 30,
                        31, 40, 50, 60, 80, 96, 100, 120, 200, 201, 300, 302, 400, 401, 403, 404,
                        409, 500, 503, 750, 1000, 1024, 1500, 2000, 4173, 5000, 6500, 7500, 8000,
                        10000, 15000, 20000, 30000, 60000, 90000, 120000, 180000, 200000, 300000,
                        2000000, 4000000, 86400000, 2592000000, 3600000,
                    ],
                    ignoreArrayIndexes: true,
                    ignoreDefaultValues: true,
                    ignoreClassFieldInitialValues: true,
                    ignoreEnums: true,
                    ignoreNumericLiteralTypes: true,
                    ignoreReadonlyClassProperties: true,
                    ignoreTypeIndexes: true,
                    enforceConst: true,
                    detectObjects: false,
                },
            ],

            // Naming conventions
            '@typescript-eslint/naming-convention': [
                'error',
                { selector: 'default', format: ['camelCase'], leadingUnderscore: 'allow' },
                { selector: 'function', format: ['camelCase'] },
                {
                    selector: 'variable',
                    format: ['camelCase', 'UPPER_CASE'],
                    leadingUnderscore: 'allow',
                },
                {
                    selector: 'variable',
                    modifiers: ['const', 'exported'],
                    format: ['UPPER_CASE'],
                },
                {
                    selector: 'variable',
                    modifiers: ['const', 'exported'],
                    types: ['function'],
                    format: ['camelCase', 'PascalCase'],
                },
                {
                    selector: 'variable',
                    types: ['function'],
                    format: ['camelCase', 'PascalCase'],
                },
                { selector: 'parameter', format: ['camelCase'], leadingUnderscore: 'allow' },
                { selector: 'typeLike', format: ['PascalCase'] },
                { selector: 'enumMember', format: ['UPPER_CASE', 'PascalCase'] },
                {
                    selector: 'variable',
                    types: ['boolean'],
                    format: ['PascalCase'],
                    prefix: ['is', 'has', 'should', 'can', 'did', 'will'],
                    filter: { regex: '^[A-Z0-9_]+$', match: false },
                },
                {
                    selector: ['objectLiteralProperty', 'typeProperty'],
                    format: null,
                    modifiers: ['requiresQuotes'],
                },
                {
                    selector: ['objectLiteralProperty', 'typeProperty'],
                    format: ['camelCase', 'UPPER_CASE', 'PascalCase', 'snake_case'],
                    leadingUnderscore: 'allow',
                },
                { selector: 'import', format: ['camelCase', 'PascalCase'] },
            ],
        },
    },

    // Test overrides
    {
        files: ['**/*.{test,spec}.{ts,tsx}', '**/__tests__/**/*.{ts,tsx}'],
        rules: {
            'max-lines-per-function': 'off',
            'max-nested-callbacks': ['error', 5],
            '@typescript-eslint/no-magic-numbers': 'off',
            'sonarjs/no-duplicate-string': 'off',
            '@typescript-eslint/no-non-null-assertion': 'off',
            // node:test registers async tests; awaiting every test() call is not
            // how the runner is intended to be used.
            '@typescript-eslint/no-floating-promises': 'off',
        },
    },

    // Plain JS files: no type information available
    {
        files: ['**/*.{js,mjs,cjs}'],
        extends: [tseslint.configs.disableTypeChecked],
        languageOptions: {
            globals: { ...globals.node, ...globals.browser },
        },
    },
);
