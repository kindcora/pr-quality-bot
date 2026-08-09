import type { getOctokit } from '@actions/github';

import { REPORT_MARKER } from './report.js';
import type { ChangedFile, PullRequestData } from './types.js';

export type Octokit = ReturnType<typeof getOctokit>;

export interface RepositoryCoordinates {
  owner: string;
  repo: string;
}

export async function fetchPullRequest(
  octokit: Octokit,
  repository: RepositoryCoordinates,
  pullNumber: number,
): Promise<PullRequestData> {
  const { data: pullRequest } = await octokit.rest.pulls.get({
    ...repository,
    pull_number: pullNumber,
  });

  const files = await octokit.paginate(octokit.rest.pulls.listFiles, {
    ...repository,
    pull_number: pullNumber,
    per_page: 100,
  });

  return {
    number: pullRequest.number,
    title: pullRequest.title,
    body: pullRequest.body ?? '',
    author: pullRequest.user?.login ?? 'unknown',
    base: pullRequest.base.ref,
    head: pullRequest.head.ref,
    draft: pullRequest.draft ?? false,
    additions: pullRequest.additions,
    deletions: pullRequest.deletions,
    changedFiles: pullRequest.changed_files,
    files: files.map(toChangedFile),
  };
}

export async function upsertReportComment(
  octokit: Octokit,
  repository: RepositoryCoordinates,
  pullNumber: number,
  body: string,
): Promise<'created' | 'updated'> {
  const comments = await octokit.paginate(octokit.rest.issues.listComments, {
    ...repository,
    issue_number: pullNumber,
    per_page: 100,
  });

  const authenticatedLogin = await getAuthenticatedLogin(octokit);
  const existing = comments.find(
    (comment) =>
      comment.body?.includes(REPORT_MARKER) === true &&
      isOwnedComment(comment.user?.login, comment.user?.type, authenticatedLogin),
  );

  if (existing) {
    await octokit.rest.issues.updateComment({
      ...repository,
      comment_id: existing.id,
      body,
    });
    return 'updated';
  }

  await octokit.rest.issues.createComment({
    ...repository,
    issue_number: pullNumber,
    body,
  });
  return 'created';
}

function toChangedFile(file: {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
}): ChangedFile {
  return {
    filename: file.filename,
    status: file.status,
    additions: file.additions,
    deletions: file.deletions,
    changes: file.changes,
  };
}

async function getAuthenticatedLogin(octokit: Octokit): Promise<string | undefined> {
  try {
    const { data } = await octokit.rest.users.getAuthenticated();
    return data.login;
  } catch {
    return undefined;
  }
}

function isOwnedComment(
  login: string | undefined,
  type: string | undefined,
  authenticatedLogin: string | undefined,
): boolean {
  if (!login) {
    return false;
  }

  return (
    login === authenticatedLogin ||
    login === 'github-actions[bot]' ||
    (type === 'Bot' && login.startsWith('pr-quality-bot'))
  );
}
