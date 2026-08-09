# Changelog

All notable changes to this project are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Updated official CI actions to v7 and refreshed compatible development dependencies.
- Kept Dependabot on the supported TypeScript 6 and Node 24 type-definition majors.

## [1.0.0] - 2026-08-09

### Added

- Deterministic PR risk scoring and severity-based quality gates.
- Checks for descriptions, conventional titles, tests, documentation, dependencies, sensitive files, and review size.
- Idempotent GitHub comment updates and job-summary output.
- Configurable glob patterns and thresholds.
- Local fixture CLI, unit tests, coverage gates, and CI verification.

[Unreleased]: https://github.com/kindcora/pr-quality-bot/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/kindcora/pr-quality-bot/releases/tag/v1.0.0
