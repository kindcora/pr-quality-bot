import type { ActionConfig, AnalysisConfig, FailOn } from './types.js';

export const defaultConfig: AnalysisConfig = {
  minDescriptionLength: 80,
  maxChangedFiles: 50,
  maxChangedLines: 1_200,
  requireConventionalTitle: true,
  requireTests: true,
  sourcePatterns: [
    '**/*.{c,cc,cpp,cs,go,h,hpp,java,js,jsx,kt,kts,php,py,rb,rs,swift,ts,tsx,vue,svelte}',
  ],
  testPatterns: [
    '**/*.{spec,test}.{js,jsx,ts,tsx}',
    '**/{test,tests,__tests__}/**',
    '**/test_*.py',
    '**/*_test.{go,py,rb,rs}',
  ],
  docsPatterns: ['**/*.md', 'docs/**', 'documentation/**'],
  ignorePatterns: [
    '**/*.snap',
    '**/coverage/**',
    '**/dist/**',
    '**/generated/**',
    '**/vendor/**',
  ],
  sensitivePatterns: [
    '.github/workflows/**',
    '**/.env*',
    '**/{auth,authentication,authorization,security,permissions}/**',
    '**/{migration,migrations}/**',
    '**/Dockerfile*',
    '**/*.{hcl,tf,tfvars}',
  ],
  dependencyPatterns: [
    '**/{package.json,package-lock.json,pnpm-lock.yaml,yarn.lock}',
    '**/{Gemfile,Gemfile.lock,go.mod,go.sum,Cargo.toml,Cargo.lock}',
    '**/{pom.xml,build.gradle,build.gradle.kts,requirements.txt,poetry.lock,pyproject.toml}',
  ],
};

export type InputReader = (name: string) => string;

export function parseActionConfig(getInput: InputReader): ActionConfig {
  return {
    ...defaultConfig,
    minDescriptionLength: readPositiveInteger(
      getInput('min-description-length'),
      defaultConfig.minDescriptionLength,
      'min-description-length',
    ),
    maxChangedFiles: readPositiveInteger(
      getInput('max-changed-files'),
      defaultConfig.maxChangedFiles,
      'max-changed-files',
    ),
    maxChangedLines: readPositiveInteger(
      getInput('max-changed-lines'),
      defaultConfig.maxChangedLines,
      'max-changed-lines',
    ),
    requireConventionalTitle: readBoolean(
      getInput('require-conventional-title'),
      defaultConfig.requireConventionalTitle,
      'require-conventional-title',
    ),
    requireTests: readBoolean(
      getInput('require-tests'),
      defaultConfig.requireTests,
      'require-tests',
    ),
    sourcePatterns: readPatterns(getInput('source-patterns'), defaultConfig.sourcePatterns),
    testPatterns: readPatterns(getInput('test-patterns'), defaultConfig.testPatterns),
    docsPatterns: readPatterns(getInput('docs-patterns'), defaultConfig.docsPatterns),
    ignorePatterns: readPatterns(getInput('ignore-patterns'), defaultConfig.ignorePatterns),
    sensitivePatterns: readPatterns(getInput('sensitive-patterns'), defaultConfig.sensitivePatterns),
    dependencyPatterns: readPatterns(
      getInput('dependency-patterns'),
      defaultConfig.dependencyPatterns,
    ),
    failOn: readFailOn(getInput('fail-on')),
    postComment: readBoolean(getInput('post-comment'), true, 'post-comment'),
  };
}

function readPatterns(value: string, fallback: string[]): string[] {
  if (value.trim() === '') {
    return fallback;
  }

  const patterns = value
    .split(/[\n,]/u)
    .map((pattern) => pattern.trim())
    .filter(Boolean);

  if (patterns.length === 0) {
    throw new Error('Pattern inputs must contain at least one non-empty glob.');
  }

  return patterns;
}

function readPositiveInteger(value: string, fallback: number, name: string): number {
  if (value.trim() === '') {
    return fallback;
  }

  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1) {
    throw new Error(`${name} must be a positive integer.`);
  }

  return number;
}

function readBoolean(value: string, fallback: boolean, name: string): boolean {
  if (value.trim() === '') {
    return fallback;
  }

  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }

  throw new Error(`${name} must be either true or false.`);
}

function readFailOn(value: string): FailOn {
  const normalized = value.trim() || 'high';
  if (normalized === 'never' || normalized === 'low' || normalized === 'medium' || normalized === 'high') {
    return normalized;
  }

  throw new Error('fail-on must be one of: never, low, medium, high.');
}
