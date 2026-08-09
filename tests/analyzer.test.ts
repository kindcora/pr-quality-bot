import { describe, expect, it } from 'vitest';

import { analyzePullRequest, blockingFindings, shouldFail } from '../src/analyzer.js';
import { defaultConfig } from '../src/config.js';
import { makePullRequest } from './fixtures.js';

describe('analyzePullRequest', () => {
  it('returns a clean report for a well-scoped and tested change', () => {
    const report = analyzePullRequest(makePullRequest());

    expect(report.score).toBe(0);
    expect(report.level).toBe('low');
    expect(report.findings).toEqual([]);
    expect(report.groups.source).toContain('src/parser.ts');
    expect(report.groups.source).not.toContain('tests/parser.test.ts');
    expect(report.groups.tests).toContain('tests/parser.test.ts');
    expect(report.groups.docs).toContain('README.md');
  });

  it('surfaces the full review risk of a large sensitive change', () => {
    const pullRequest = makePullRequest({
      title: 'Update login',
      body: '<!-- template text does not count -->',
      additions: 2_500,
      deletions: 500,
      changedFiles: 120,
      files: [
        {
          filename: '.github/workflows/release.yml',
          status: 'modified',
          additions: 20,
          deletions: 5,
          changes: 25,
        },
        {
          filename: 'src/auth/login.ts',
          status: 'modified',
          additions: 200,
          deletions: 80,
          changes: 280,
        },
        {
          filename: 'package-lock.json',
          status: 'modified',
          additions: 2_280,
          deletions: 415,
          changes: 2_695,
        },
      ],
    });

    const report = analyzePullRequest(pullRequest);
    const ids = report.findings.map((finding) => finding.id);

    expect(report.score).toBe(100);
    expect(report.level).toBe('critical');
    expect(ids).toEqual([
      'sensitive-files',
      'size',
      'dependencies',
      'description',
      'tests',
      'documentation',
      'title',
    ]);
  });

  it('ignores generated source files when checking for tests', () => {
    const pullRequest = makePullRequest({
      additions: 10,
      deletions: 2,
      changedFiles: 1,
      files: [
        {
          filename: 'dist/generated-client.ts',
          status: 'modified',
          additions: 10,
          deletions: 2,
          changes: 12,
        },
      ],
    });

    const report = analyzePullRequest(pullRequest);

    expect(report.findings).toEqual([]);
    expect(report.groups.ignored).toEqual(['dist/generated-client.ts']);
  });

  it('marks a missing test as moderate risk', () => {
    const pullRequest = makePullRequest({
      additions: 20,
      deletions: 5,
      changedFiles: 1,
      files: [
        {
          filename: 'src/feature.ts',
          status: 'added',
          additions: 20,
          deletions: 5,
          changes: 25,
        },
      ],
    });

    const report = analyzePullRequest(pullRequest);

    expect(report.findings.map((finding) => finding.id)).toEqual(['tests']);
    expect(report.level).toBe('moderate');
  });

  it('does not treat tests inside an auth folder as sensitive production files', () => {
    const pullRequest = makePullRequest({
      additions: 15,
      deletions: 2,
      changedFiles: 1,
      files: [
        {
          filename: 'tests/auth/login.test.ts',
          status: 'modified',
          additions: 15,
          deletions: 2,
          changes: 17,
        },
      ],
    });

    const report = analyzePullRequest(pullRequest);

    expect(report.groups.source).toEqual([]);
    expect(report.groups.sensitive).toEqual([]);
    expect(report.groups.tests).toEqual(['tests/auth/login.test.ts']);
    expect(report.findings).toEqual([]);
  });

  it('can disable title and test requirements', () => {
    const report = analyzePullRequest(
      makePullRequest({
        title: 'A plain title',
        files: [
          {
            filename: 'src/feature.ts',
            status: 'added',
            additions: 10,
            deletions: 0,
            changes: 10,
          },
        ],
      }),
      { ...defaultConfig, requireConventionalTitle: false, requireTests: false },
    );

    expect(report.findings).toEqual([]);
  });
});

describe('shouldFail', () => {
  const report = analyzePullRequest(
    makePullRequest({
      files: [
        {
          filename: 'src/feature.ts',
          status: 'added',
          additions: 20,
          deletions: 0,
          changes: 20,
        },
      ],
    }),
  );

  it('respects severity thresholds', () => {
    expect(shouldFail(report, 'low')).toBe(true);
    expect(shouldFail(report, 'medium')).toBe(true);
    expect(shouldFail(report, 'high')).toBe(false);
    expect(shouldFail(report, 'never')).toBe(false);
  });

  it('returns only findings at or above the configured threshold', () => {
    expect(blockingFindings(report, 'medium').map((finding) => finding.severity)).toEqual([
      'medium',
    ]);
    expect(blockingFindings(report, 'high')).toEqual([]);
    expect(blockingFindings(report, 'never')).toEqual([]);
  });
});
