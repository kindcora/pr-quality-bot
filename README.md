# PR Quality Bot

[![CI](https://github.com/kindcora/pr-quality-bot/actions/workflows/ci.yml/badge.svg)](https://github.com/kindcora/pr-quality-bot/actions/workflows/ci.yml)
![Node.js 24](https://img.shields.io/badge/runtime-Node.js%2024-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/built%20with-TypeScript-3178C6?logo=typescript&logoColor=white)
![License: MIT](https://img.shields.io/badge/license-MIT-0B7285)

PR Quality Bot is a reusable GitHub Action that turns pull-request metadata into a focused review-risk report. It checks change size, description quality, test signals, dependency updates, and sensitive files without checking out or executing code from the pull request.

It is deterministic, configurable, and free of external services or AI API keys.

## What It Detects

| Signal | Default severity | Why it matters |
| --- | --- | --- |
| Workflow, auth, migration, infrastructure, or secret-related files | High | These changes need focused ownership and review |
| Very large review surface | Medium or high | Oversized PRs are harder to review accurately |
| Source changes without matching tests | Medium | The change may lack regression protection |
| Dependency manifest or lockfile changes | Medium | Supply-chain and compatibility review may be needed |
| Short or empty PR description | Medium | Reviewers lack intent and validation context |
| Substantial source changes without docs | Low | User or maintainer documentation may be stale |
| Non-conventional PR title | Low | Release notes and repository history become less consistent |

## Example Report

| Risk | Score | Changed files | Lines | Findings |
| --- | ---: | ---: | ---: | ---: |
| **High** | **50/100** | 6 | +420 / -85 | 2 |

| Severity | Check | Details |
| --- | --- | --- |
| **High** | Request focused review | Security, deployment, migration, workflow, or infrastructure files changed. |
| **Medium** | Review dependency changes | Dependency manifests or lockfiles changed. Check provenance, licensing, and release notes. |

The action writes the full report to the job summary and creates one pull-request comment. Later runs update that comment instead of posting duplicates.

## Quick Start

Create `.github/workflows/pr-quality.yml` in the repository you want to review:

```yaml
name: PR quality

on:
  pull_request:
    types: [opened, synchronize, reopened, edited, ready_for_review]

permissions:
  contents: read
  pull-requests: write

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - name: Analyze pull request
        uses: kindcora/pr-quality-bot@v1
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          fail-on: high
```

No checkout step is needed.

For pull requests from forks, GitHub may provide a read-only token. Analysis and the job summary still work; the action emits a warning if it cannot publish the comment.

## Configuration

| Input | Default | Description |
| --- | --- | --- |
| `github-token` | required | Token used to read the PR and write its report comment |
| `post-comment` | `true` | Create or update the report comment |
| `fail-on` | `high` | Lowest finding severity that fails the action: `never`, `low`, `medium`, or `high` |
| `min-description-length` | `80` | Minimum visible characters in the PR description; HTML comments do not count |
| `max-changed-files` | `50` | File count that triggers a size finding |
| `max-changed-lines` | `1200` | Additions plus deletions that trigger a size finding |
| `require-conventional-title` | `true` | Require a Conventional Commits-style PR title |
| `require-tests` | `true` | Flag source changes with no matching test file |
| `source-patterns` | common source extensions | Replacement source globs, comma-separated or multiline |
| `test-patterns` | common test conventions | Replacement test globs, comma-separated or multiline |
| `docs-patterns` | Markdown and docs folders | Replacement documentation globs |
| `ignore-patterns` | generated, coverage, vendor, snapshots | Replacement ignored-file globs |
| `sensitive-patterns` | workflows, auth, migrations, IaC | Replacement sensitive-file globs |
| `dependency-patterns` | common manifests and lockfiles | Replacement dependency-file globs |

Custom pattern inputs replace their default list. They support [picomatch](https://github.com/micromatch/picomatch) glob syntax.

Example for a monorepo:

```yaml
- uses: kindcora/pr-quality-bot@v1
  with:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    max-changed-files: 30
    max-changed-lines: 800
    source-patterns: |
      apps/**/*.{ts,tsx}
      packages/**/*.ts
    test-patterns: |
      **/*.{spec,test}.{ts,tsx}
      e2e/**
    ignore-patterns: |
      **/dist/**
      **/*.generated.ts
```

## Outputs

| Output | Value |
| --- | --- |
| `risk-score` | Integer from 0 to 100 |
| `risk-level` | `low`, `moderate`, `high`, or `critical` |
| `findings-count` | Number of findings |
| `report` | Complete Markdown report |

Each low, medium, and high finding adds 8, 18, and 32 points respectively. The score is capped at 100. A high-severity finding always makes the overall level at least high, and a medium finding makes it at least moderate.

## Local Development

Requirements: Node.js 20 or newer and npm.

```bash
npm ci
npm run check
npm run test:coverage
npm run analyze -- examples/pull-request.json
npm run build
```

The analyzer CLI accepts a JSON pull-request fixture and prints the same Markdown report used by the action.

## Project Structure

```text
src/analyzer.ts  Pure rule engine and risk scoring
src/config.ts    Validated action-input parsing and defaults
src/github.ts    GitHub API reads and idempotent comment updates
src/report.ts    Markdown report rendering
src/index.ts     GitHub Action entry point
src/cli.ts       Local fixture runner
tests/           Unit and adapter tests
dist/            Bundled action checked into release tags
```

## Publishing

1. Run `npm run check && npm run build`.
2. Commit `dist/`, create a semantic tag such as `v1.0.0`, and push it.
3. Point the moving major tag `v1` at the same commit.
4. Test the public tag from a second repository before listing it on GitHub Marketplace.

Keep `dist/` committed: JavaScript actions execute the bundled entry point directly and do not install dependencies on the runner.

## Security

The action reads pull-request metadata and changed-file paths through the GitHub API. It never checks out, imports, evaluates, or executes pull-request content. Use the minimum workflow permissions shown above and pin third-party actions according to your repository policy.

See [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## License

[MIT](LICENSE)
