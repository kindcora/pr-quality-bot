import * as core from '@actions/core';
import * as github from '@actions/github';

import { analyzePullRequest, blockingFindings } from './analyzer.js';
import { parseActionConfig } from './config.js';
import { fetchPullRequest, upsertReportComment } from './github.js';
import { renderReport } from './report.js';

export async function run(): Promise<void> {
  try {
    const pullNumber = github.context.payload.pull_request?.number;
    if (!pullNumber) {
      throw new Error('PR Quality Bot only runs on pull request events.');
    }

    const token = core.getInput('github-token', { required: true });
    const config = parseActionConfig((name) => core.getInput(name));
    const octokit = github.getOctokit(token);
    const repository = github.context.repo;
    const pullRequest = await fetchPullRequest(octokit, repository, pullNumber);
    const report = analyzePullRequest(pullRequest, config);
    const markdown = renderReport(pullRequest, report);

    core.setOutput('risk-score', report.score.toString());
    core.setOutput('risk-level', report.level);
    core.setOutput('findings-count', report.findings.length.toString());
    core.setOutput('report', markdown);

    await core.summary.addRaw(markdown).write();

    if (config.postComment) {
      try {
        const result = await upsertReportComment(octokit, repository, pullNumber, markdown);
        core.info(`Report comment ${result}.`);
      } catch (error) {
        core.warning(`Could not publish the PR comment: ${errorMessage(error)}`);
      }
    }

    const blocking = blockingFindings(report, config.failOn);
    if (blocking.length > 0) {
      const blockers = blocking.map((finding) => finding.title).join(', ');
      core.setFailed(`PR quality gate failed (${config.failOn}+): ${blockers}`);
    }
  } catch (error) {
    core.setFailed(errorMessage(error));
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

void run();
