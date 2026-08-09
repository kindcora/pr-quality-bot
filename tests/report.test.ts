import { describe, expect, it } from 'vitest';

import { analyzePullRequest } from '../src/analyzer.js';
import { renderReport, REPORT_MARKER } from '../src/report.js';
import { makePullRequest } from './fixtures.js';

describe('renderReport', () => {
  it('renders a compact success report with the stable marker', () => {
    const pullRequest = makePullRequest();
    const markdown = renderReport(pullRequest, analyzePullRequest(pullRequest));

    expect(markdown).toContain(REPORT_MARKER);
    expect(markdown).toContain('| **Low** | **0/100** |');
    expect(markdown).toContain('No quality or review-risk signals were detected.');
    expect(markdown).toContain('pull request #42');
  });

  it('escapes table delimiters and unsafe inline-code delimiters', () => {
    const pullRequest = makePullRequest({
      files: [
        {
          filename: 'src/odd|`name.ts',
          status: 'added',
          additions: 10,
          deletions: 0,
          changes: 10,
        },
      ],
    });
    const markdown = renderReport(pullRequest, analyzePullRequest(pullRequest));

    expect(markdown).toContain('src/odd\\|\'name.ts');
  });
});
