import { describe, expect, it, vi } from 'vitest';

import {
  fetchPullRequest,
  type Octokit,
  upsertReportComment,
} from '../src/github.js';
import { REPORT_MARKER } from '../src/report.js';

const repository = { owner: 'octo', repo: 'project' };

describe('fetchPullRequest', () => {
  it('normalizes GitHub API data for the analyzer', async () => {
    const get = vi.fn().mockResolvedValue({
      data: {
        number: 7,
        title: 'feat: ship it',
        body: null,
        user: null,
        base: { ref: 'main' },
        head: { ref: 'feature' },
        draft: null,
        additions: 4,
        deletions: 1,
        changed_files: 1,
      },
    });
    const listFiles = vi.fn();
    const paginate = vi.fn().mockResolvedValue([
      {
        filename: 'src/index.ts',
        status: 'modified',
        additions: 4,
        deletions: 1,
        changes: 5,
      },
    ]);
    const octokit = {
      rest: { pulls: { get, listFiles } },
      paginate,
    } as unknown as Octokit;

    const result = await fetchPullRequest(octokit, repository, 7);

    expect(get).toHaveBeenCalledWith({ ...repository, pull_number: 7 });
    expect(paginate).toHaveBeenCalledWith(listFiles, {
      ...repository,
      pull_number: 7,
      per_page: 100,
    });
    expect(result).toMatchObject({
      number: 7,
      body: '',
      author: 'unknown',
      draft: false,
      changedFiles: 1,
    });
  });
});

describe('upsertReportComment', () => {
  it('updates its existing report comment', async () => {
    const listComments = vi.fn();
    const updateComment = vi.fn().mockResolvedValue({});
    const createComment = vi.fn();
    const getAuthenticated = vi.fn().mockResolvedValue({ data: { login: 'quality-bot[bot]' } });
    const paginate = vi.fn().mockResolvedValue([
      {
        id: 99,
        body: `${REPORT_MARKER}\nold`,
        user: { login: 'quality-bot[bot]', type: 'Bot' },
      },
    ]);
    const octokit = {
      paginate,
      rest: {
        issues: { listComments, updateComment, createComment },
        users: { getAuthenticated },
      },
    } as unknown as Octokit;

    const result = await upsertReportComment(octokit, repository, 7, 'new report');

    expect(result).toBe('updated');
    expect(updateComment).toHaveBeenCalledWith({
      ...repository,
      comment_id: 99,
      body: 'new report',
    });
    expect(createComment).not.toHaveBeenCalled();
  });

  it('creates a comment when no owned report exists', async () => {
    const listComments = vi.fn();
    const updateComment = vi.fn();
    const createComment = vi.fn().mockResolvedValue({});
    const getAuthenticated = vi.fn().mockRejectedValue(new Error('not available'));
    const paginate = vi.fn().mockResolvedValue([
      {
        id: 2,
        body: `${REPORT_MARKER}\nspoofed`,
        user: { login: 'someone', type: 'User' },
      },
    ]);
    const octokit = {
      paginate,
      rest: {
        issues: { listComments, updateComment, createComment },
        users: { getAuthenticated },
      },
    } as unknown as Octokit;

    const result = await upsertReportComment(octokit, repository, 7, 'new report');

    expect(result).toBe('created');
    expect(createComment).toHaveBeenCalledWith({
      ...repository,
      issue_number: 7,
      body: 'new report',
    });
    expect(updateComment).not.toHaveBeenCalled();
  });
});
