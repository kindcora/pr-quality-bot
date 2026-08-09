import { describe, expect, it } from 'vitest';

import { defaultConfig, parseActionConfig } from '../src/config.js';

function reader(values: Record<string, string> = {}): (name: string) => string {
  return (name) => values[name] ?? '';
}

describe('parseActionConfig', () => {
  it('uses documented defaults for empty action inputs', () => {
    const config = parseActionConfig(reader());

    expect(config).toMatchObject({
      ...defaultConfig,
      failOn: 'high',
      postComment: true,
    });
  });

  it('parses custom scalars and multiline patterns', () => {
    const config = parseActionConfig(
      reader({
        'fail-on': 'medium',
        'post-comment': 'false',
        'max-changed-files': '12',
        'max-changed-lines': '400',
        'min-description-length': '30',
        'require-conventional-title': 'false',
        'require-tests': 'false',
        'source-patterns': 'app/**/*.ts\nlib/**/*.ts, packages/**/*.tsx',
      }),
    );

    expect(config.failOn).toBe('medium');
    expect(config.postComment).toBe(false);
    expect(config.maxChangedFiles).toBe(12);
    expect(config.sourcePatterns).toEqual([
      'app/**/*.ts',
      'lib/**/*.ts',
      'packages/**/*.tsx',
    ]);
  });

  it.each([
    ['fail-on', 'urgent', 'fail-on must be one of'],
    ['post-comment', 'yes', 'post-comment must be either true or false'],
    ['max-changed-lines', '0', 'max-changed-lines must be a positive integer'],
  ])('rejects invalid %s values', (name, value, message) => {
    expect(() => parseActionConfig(reader({ [name]: value }))).toThrow(message);
  });
});
