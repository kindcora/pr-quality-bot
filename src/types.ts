export type Severity = 'low' | 'medium' | 'high';
export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical';
export type FailOn = Severity | 'never';

export interface ChangedFile {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
}

export interface PullRequestData {
  number: number;
  title: string;
  body: string;
  author: string;
  base: string;
  head: string;
  draft: boolean;
  additions: number;
  deletions: number;
  changedFiles: number;
  files: ChangedFile[];
}

export interface AnalysisConfig {
  minDescriptionLength: number;
  maxChangedFiles: number;
  maxChangedLines: number;
  requireConventionalTitle: boolean;
  requireTests: boolean;
  sourcePatterns: string[];
  testPatterns: string[];
  docsPatterns: string[];
  ignorePatterns: string[];
  sensitivePatterns: string[];
  dependencyPatterns: string[];
}

export interface Finding {
  id:
    | 'description'
    | 'dependencies'
    | 'documentation'
    | 'sensitive-files'
    | 'size'
    | 'tests'
    | 'title';
  severity: Severity;
  title: string;
  detail: string;
  files?: string[];
}

export interface FileGroups {
  analyzed: string[];
  dependencies: string[];
  docs: string[];
  ignored: string[];
  sensitive: string[];
  source: string[];
  tests: string[];
}

export interface AnalysisReport {
  score: number;
  level: RiskLevel;
  findings: Finding[];
  metrics: {
    additions: number;
    changedFiles: number;
    deletions: number;
    changedLines: number;
  };
  groups: FileGroups;
}

export interface ActionConfig extends AnalysisConfig {
  failOn: FailOn;
  postComment: boolean;
}
