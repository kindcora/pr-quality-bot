# Contributing

Thanks for improving PR Quality Bot.

## Development

1. Create a focused branch from `main`.
2. Install dependencies with `npm ci`.
3. Add or update tests for behavior changes.
4. Run `npm run check` and `npm run test:coverage`.
5. Run `npm run build` and include `dist/` changes in the pull request.

Keep rules deterministic and explainable. A finding should identify a concrete review risk and tell the author what to check next. Avoid rules that inspect source content or require executing code from the pull request.

## Pull Requests

Use a Conventional Commits-style title, explain the motivation, and include a fixture or test that demonstrates the new behavior. Changes to default severities or thresholds should describe their expected false-positive tradeoff.
