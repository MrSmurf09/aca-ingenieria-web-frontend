import { describe, expect, it } from 'vitest';

// Raw source of every screen and feature file, so the convention is checked without rendering anything.
const sources = import.meta.glob<string>(
  ['../pages/**/*.tsx', '../features/**/*.tsx', '!../**/*.test.tsx'],
  { query: '?raw', import: 'default', eager: true }
);

const offendersOf = (isOffender: (path: string, source: string) => boolean) =>
  Object.entries(sources)
    .filter(([path, source]) => isOffender(path, source))
    .map(([path]) => path);

// A query that is still loading reads `.isLoading`, or is destructured as `isLoading`.
const READS_LOADING_QUERY = /\.isLoading\b|\bisLoading\b\s*[,}:=]/;

describe('loading convention (DESIGN.md "Loading")', () => {
  it('finds the files it checks', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(0);
  });

  it('never shows the spinner while a page or feature loads its data', () => {
    expect(offendersOf((_, source) => source.includes('LoaderComponent'))).toEqual([]);
  });

  it('draws a skeleton in every page that waits for a query', () => {
    expect(
      offendersOf(
        (path, source) =>
          path.includes('/pages/') &&
          READS_LOADING_QUERY.test(source) &&
          !source.includes('SkeletonComponent')
      )
    ).toEqual([]);
  });

  it('draws a skeleton in every modal or drawer that waits for a query', () => {
    expect(
      offendersOf(
        (_, source) =>
          /\b(ModalComponent|DrawerComponent)\b/.test(source) &&
          READS_LOADING_QUERY.test(source) &&
          !source.includes('SkeletonComponent')
      )
    ).toEqual([]);
  });
});
