import picomatch from 'picomatch';

import { defaultConfig } from './config.js';
import type {
  AnalysisConfig,
  AnalysisReport,
  FailOn,
  FileGroups,
  Finding,
  PullRequestData,
  RiskLevel,
  Severity,
} from './types.js';

const CONVENTIONAL_TITLE =
  /^(build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test)(\([^)]+\))?!?:\s+\S/u;

const severityPoints: Record<Severity, number> = {
  low: 8,
  medium: 18,
  high: 32,
};

const severityRank: Record<Severity, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

export function analyzePullRequest(
  pullRequest: PullRequestData,
  config: AnalysisConfig = defaultConfig,
): AnalysisReport {
  const groups = classifyFiles(pullRequest, config);
  const findings: Finding[] = [];
  const changedLines = pullRequest.additions + pullRequest.deletions;

  checkTitle(pullRequest, config, findings);
  checkDescription(pullRequest, config, findings);
  checkSize(pullRequest, changedLines, config, findings);
  checkTests(groups, config, findings);
  checkSensitiveFiles(groups, findings);
  checkDependencies(groups, findings);
  checkDocumentation(groups, changedLines, findings);

  findings.sort(
    (left, right) =>
      severityRank[right.severity] - severityRank[left.severity] || left.id.localeCompare(right.id),
  );

  const score = Math.min(
    100,
    findings.reduce((total, finding) => total + severityPoints[finding.severity], 0),
  );

  return {
    score,
    level: riskLevelForScore(score, findings),
    findings,
    metrics: {
      additions: pullRequest.additions,
      changedFiles: pullRequest.changedFiles,
      deletions: pullRequest.deletions,
      changedLines,
    },
    groups,
  };
}

export function shouldFail(report: AnalysisReport, failOn: FailOn): boolean {
  return blockingFindings(report, failOn).length > 0;
}

export function blockingFindings(report: AnalysisReport, failOn: FailOn): Finding[] {
  if (failOn === 'never') {
    return [];
  }

  const threshold = severityRank[failOn];
  return report.findings.filter((finding) => severityRank[finding.severity] >= threshold);
}

function classifyFiles(pullRequest: PullRequestData, config: AnalysisConfig): FileGroups {
  const filenames = pullRequest.files.map((file) => file.filename);
  const ignored = filterMatches(filenames, config.ignorePatterns);
  const ignoredSet = new Set(ignored);
  const analyzed = filenames.filter((filename) => !ignoredSet.has(filename));
  const tests = filterMatches(analyzed, config.testPatterns);
  const docs = filterMatches(analyzed, config.docsPatterns);
  const nonProductionFiles = new Set([...tests, ...docs]);

  return {
    analyzed,
    dependencies: filterMatches(analyzed, config.dependencyPatterns),
    docs,
    ignored,
    sensitive: filterMatches(analyzed, config.sensitivePatterns).filter(
      (filename) => !nonProductionFiles.has(filename),
    ),
    source: filterMatches(analyzed, config.sourcePatterns).filter(
      (filename) => !nonProductionFiles.has(filename),
    ),
    tests,
  };
}

function filterMatches(filenames: string[], patterns: string[]): string[] {
  const isMatch = picomatch(patterns, { dot: true });
  return filenames.filter((filename) => isMatch(filename));
}

function checkTitle(
  pullRequest: PullRequestData,
  config: AnalysisConfig,
  findings: Finding[],
): void {
  if (config.requireConventionalTitle && !CONVENTIONAL_TITLE.test(pullRequest.title.trim())) {
    findings.push({
      id: 'title',
      severity: 'low',
      title: 'Use a conventional PR title',
      detail: 'Start the title with a type such as `feat:`, `fix:`, `docs:`, or `chore:`.',
    });
  }
}

function checkDescription(
  pullRequest: PullRequestData,
  config: AnalysisConfig,
  findings: Finding[],
): void {
  const visibleBody = pullRequest.body.replace(/<!--[\s\S]*?-->/gu, '').trim();
  if (visibleBody.length < config.minDescriptionLength) {
    findings.push({
      id: 'description',
      severity: 'medium',
      title: 'Explain the change',
      detail: `The visible description has ${visibleBody.length} characters; the configured minimum is ${config.minDescriptionLength}.`,
    });
  }
}

function checkSize(
  pullRequest: PullRequestData,
  changedLines: number,
  config: AnalysisConfig,
  findings: Finding[],
): void {
  const filesRatio = pullRequest.changedFiles / config.maxChangedFiles;
  const linesRatio = changedLines / config.maxChangedLines;
  const ratio = Math.max(filesRatio, linesRatio);
  if (ratio <= 1) {
    return;
  }

  findings.push({
    id: 'size',
    severity: ratio > 2 ? 'high' : 'medium',
    title: 'Reduce the review surface',
    detail: `${pullRequest.changedFiles} files and ${changedLines} changed lines exceed the configured review limit (${config.maxChangedFiles} files or ${config.maxChangedLines} lines).`,
  });
}

function checkTests(groups: FileGroups, config: AnalysisConfig, findings: Finding[]): void {
  if (config.requireTests && groups.source.length > 0 && groups.tests.length === 0) {
    findings.push({
      id: 'tests',
      severity: 'medium',
      title: 'Add or update tests',
      detail: 'Source files changed, but no matching test file is part of this pull request.',
      files: preview(groups.source),
    });
  }
}

function checkSensitiveFiles(groups: FileGroups, findings: Finding[]): void {
  if (groups.sensitive.length > 0) {
    findings.push({
      id: 'sensitive-files',
      severity: 'high',
      title: 'Request focused review',
      detail: 'Security, deployment, migration, workflow, or infrastructure files changed.',
      files: preview(groups.sensitive),
    });
  }
}

function checkDependencies(groups: FileGroups, findings: Finding[]): void {
  if (groups.dependencies.length > 0) {
    findings.push({
      id: 'dependencies',
      severity: 'medium',
      title: 'Review dependency changes',
      detail: 'Dependency manifests or lockfiles changed. Check provenance, licensing, and release notes.',
      files: preview(groups.dependencies),
    });
  }
}

function checkDocumentation(
  groups: FileGroups,
  changedLines: number,
  findings: Finding[],
): void {
  if (groups.source.length > 0 && changedLines >= 200 && groups.docs.length === 0) {
    findings.push({
      id: 'documentation',
      severity: 'low',
      title: 'Check documentation impact',
      detail: 'This is a substantial source change with no matching documentation update.',
    });
  }
}

function preview(files: string[]): string[] {
  return files.slice(0, 5);
}

function riskLevelForScore(score: number, findings: Finding[]): RiskLevel {
  if (score >= 70) {
    return 'critical';
  }
  if (score >= 45 || findings.some((finding) => finding.severity === 'high')) {
    return 'high';
  }
  if (score >= 20 || findings.some((finding) => finding.severity === 'medium')) {
    return 'moderate';
  }
  return 'low';
}
