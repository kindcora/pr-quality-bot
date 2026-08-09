import type { AnalysisReport, Finding, PullRequestData } from './types.js';

export const REPORT_MARKER = '<!-- pr-quality-bot:report:v1 -->';

export function renderReport(pullRequest: PullRequestData, report: AnalysisReport): string {
  const lines = [
    REPORT_MARKER,
    '## PR Quality Report',
    '',
    '| Risk | Score | Changed files | Lines | Findings |',
    '| --- | ---: | ---: | ---: | ---: |',
    `| **${capitalize(report.level)}** | **${report.score}/100** | ${report.metrics.changedFiles} | +${report.metrics.additions} / -${report.metrics.deletions} | ${report.findings.length} |`,
    '',
  ];

  if (report.findings.length === 0) {
    lines.push('No quality or review-risk signals were detected.', '');
  } else {
    lines.push(
      '### Findings',
      '',
      '| Severity | Check | Details |',
      '| --- | --- | --- |',
      ...report.findings.map(renderFinding),
      '',
    );
  }

  lines.push(
    '<details>',
    '<summary>File classification</summary>',
    '',
    `- Source: ${report.groups.source.length}`,
    `- Tests: ${report.groups.tests.length}`,
    `- Documentation: ${report.groups.docs.length}`,
    `- Sensitive: ${report.groups.sensitive.length}`,
    `- Dependencies: ${report.groups.dependencies.length}`,
    `- Ignored/generated: ${report.groups.ignored.length}`,
    '',
    '</details>',
    '',
    `Analyzed pull request #${pullRequest.number} at its current revision. This report is advisory; human review remains authoritative.`,
  );

  return lines.join('\n');
}

function renderFinding(finding: Finding): string {
  const files = finding.files?.length
    ? ` Files: ${finding.files.map(inlineCode).join(', ')}.`
    : '';
  return `| **${capitalize(finding.severity)}** | ${escapeTable(finding.title)} | ${escapeTable(finding.detail + files)} |`;
}

function inlineCode(value: string): string {
  return `\`${value.replaceAll('`', "'")}\``;
}

function escapeTable(value: string): string {
  return value.replaceAll('|', '\\|').replaceAll('\n', ' ');
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
