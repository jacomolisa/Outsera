import { readFileSync } from 'node:fs';

export const CHALLENGE_CSV = 'docs/challenge/Movielist.csv';

export function fixtureCsv(scenario: string): string {
  return `test/fixtures/${scenario}/movielist.csv`;
}

export function expectedOf(scenario: string): any {
  return JSON.parse(readFileSync(`test/fixtures/${scenario}/expected.json`, 'utf8'));
}

export async function getJson(app: { request: (path: string) => Response | Promise<Response> }, path: string) {
  const response = await app.request(path);
  return { status: response.status, body: (await response.json()) as any };
}

/** Envelope esperado de uma lista que cabe na primeira página. */
export function listOf(items: unknown[]) {
  return { data: items, page: 1, limit: 20, total: items.length, nextPage: null };
}

export function idsOf(body: { data: { id: number }[] }): number[] {
  return body.data.map((item) => item.id);
}
