import type { PullRequestData } from '../src/types.js';

export function makePullRequest(overrides: Partial<PullRequestData> = {}): PullRequestData {
  return {
    number: 42,
    title: 'feat(parser): support quoted values',
    body: 'This change supports quoted configuration values and documents the expected parsing behavior for maintainers.',
    author: 'octocat',
    base: 'main',
    head: 'feature/quoted-values',
    draft: false,
    additions: 80,
    deletions: 20,
    changedFiles: 3,
    files: [
      {
        filename: 'src/parser.ts',
        status: 'modified',
        additions: 50,
        deletions: 10,
        changes: 60,
      },
      {
        filename: 'tests/parser.test.ts',
        status: 'modified',
        additions: 25,
        deletions: 10,
        changes: 35,
      },
      {
        filename: 'README.md',
        status: 'modified',
        additions: 5,
        deletions: 0,
        changes: 5,
      },
    ],
    ...overrides,
  };
}
