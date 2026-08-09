import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { analyzePullRequest } from './analyzer.js';
import { renderReport } from './report.js';
import type { PullRequestData } from './types.js';

async function main(): Promise<void> {
  const inputPath = process.argv[2];
  if (!inputPath) {
    throw new Error('Usage: npm run analyze -- <pull-request.json>');
  }

  const absolutePath = resolve(inputPath);
  const input = JSON.parse(await readFile(absolutePath, 'utf8')) as unknown;
  const pullRequest = validatePullRequest(input);
  const report = analyzePullRequest(pullRequest);
  process.stdout.write(`${renderReport(pullRequest, report)}\n`);
}

function validatePullRequest(input: unknown): PullRequestData {
  if (
    typeof input !== 'object' ||
    input === null ||
    !('number' in input) ||
    typeof input.number !== 'number' ||
    !('title' in input) ||
    typeof input.title !== 'string' ||
    !('files' in input) ||
    !Array.isArray(input.files)
  ) {
    throw new Error('Input is not a valid pull-request fixture.');
  }

  return input as PullRequestData;
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
