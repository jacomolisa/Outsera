import { readFileSync } from 'node:fs';

export const CHALLENGE_CSV = 'docs/challenge/Movielist.csv';

export function fixtureCsv(scenario: string): string {
  return `test/fixtures/${scenario}/movielist.csv`;
}

export function expectedOf(scenario: string): any {
  return JSON.parse(readFileSync(`test/fixtures/${scenario}/expected.json`, 'utf8'));
}
