import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import eslintPluginPrettier from 'eslint-plugin-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import { defineConfig, globalIgnores } from 'eslint/config';

// A feature is only ever reached via its public index.ts (@features/<name>),
// never by reaching into its internals (@features/<name>/<anything>).
const noFeatureInternals = {
  group: ['@features/*/*'],
  message:
    "Import only from the feature's public index.ts (@features/<name>), never reach into its internals.",
};

const INLINE_STYLE_SELECTOR = {
  selector: "JSXAttribute[name.name='style']",
  message:
    'No inline styles: move them to the component\'s .scss under a BEM class (DESIGN.md "Styles").',
};

const IMPORT_META_ENV_SELECTOR = {
  selector: "MemberExpression[object.type='MetaProperty'][property.name='env']",
  message:
    'Read configuration through `env` (@shared/lib/core/env), which validates it; never import.meta.env.',
};

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite,
      prettier,
    ],
    plugins: {
      prettier: eslintPluginPrettier,
    },
    rules: {
      'prettier/prettier': 'error',
      'no-restricted-imports': ['error', { patterns: [noFeatureInternals] }],
    },
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
  },
  {
    // No inline styles (DESIGN.md "Styles"): every style lives in the component's own .scss under a BEM class;
    // a value that varies becomes a modifier class. No exceptions, tests included.
    files: ['src/**/*.tsx'],
    rules: {
      'no-restricted-syntax': ['error', INLINE_STYLE_SELECTOR, IMPORT_META_ENV_SELECTOR],
    },
  },
  {
    // Environment variables are read once, validated, in shared/lib/core/env.ts; everything else imports `env`.
    files: ['src/**/*.ts'],
    ignores: ['src/shared/lib/core/env.ts'],
    rules: {
      'no-restricted-syntax': ['error', IMPORT_META_ENV_SELECTOR],
    },
  },
  {
    // shared/ (ui + lib) must not import from app/ or any feature at all —
    // see AGENTS.md's "Dependency rule". No exceptions for this layer.
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            noFeatureInternals,
            {
              group: ['@features', '@features/**', '@app', '@app/**'],
              message:
                "shared/ must not import from app/ or any feature — see AGENTS.md's dependency rule.",
            },
          ],
        },
      ],
    },
  },
  {
    // app/ must not import from a specific feature, except the 3 documented
    // composition-root files (see app/README.md), which get their own block
    // below re-allowing it.
    files: ['src/app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            noFeatureInternals,
            {
              group: ['@features', '@features/**'],
              message:
                'app/ must not import from a specific feature (except the 3 documented composition-root files) — see app/README.md.',
            },
          ],
        },
      ],
    },
  },
  {
    // Accessibility: every component, page and feature (not only shared/ui) is checked with
    // eslint-plugin-jsx-a11y recommended.
    files: ['src/**/*.tsx'],
    extends: [jsxA11y.flatConfigs.recommended],
    rules: {
      // Cards wrap the input and nest their text a level deeper than the default depth of 2.
      'jsx-a11y/label-has-associated-control': ['error', { depth: 3 }],
    },
  },
  {
    // The 3 documented composition-root exceptions to the app -> features
    // boundary. Still subject to noFeatureInternals (none of them need to
    // reach into a feature's internals — they all import the public index).
    files: [
      'src/app/store/root-reducer.store.ts',
      'src/app/routes/inner-content.route.tsx',
      'src/app/layout/navbar-main/navbar-main.component.tsx',
    ],
    rules: {
      'no-restricted-imports': ['error', { patterns: [noFeatureInternals] }],
    },
  },
]);
