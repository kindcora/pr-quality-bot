# Security Policy

## Supported Versions

Security fixes are applied to the latest major release.

## Reporting a Vulnerability

Use GitHub's private vulnerability reporting feature for this repository. Do not open a public issue for a suspected vulnerability.

Include the affected version, workflow event, token permissions, reproduction steps, and expected impact. You should receive an acknowledgement within seven days.

## Trust Model

PR Quality Bot reads pull-request metadata and file paths from the GitHub API. It does not check out or execute pull-request code. The default example uses the `pull_request` event with `contents: read` and `pull-requests: write` permissions.

Repository administrators remain responsible for token permissions, event selection, action pinning, branch protection, and review policy.
