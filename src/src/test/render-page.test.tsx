// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

import { accessibilityViolations, renderPage } from './render-page';

// An input with no label is a real violation (rule `label`) that jsx-a11y does not flag at lint time.
describe('accessibilityViolations', () => {
  it('reports a real violation, so a clean page result means something', async () => {
    const { container } = await renderPage(<input id="unlabelled" />);

    const violations = await accessibilityViolations(container);

    expect(violations.map((violation) => violation.id)).toContain('label');
  });

  it('reports nothing for a labelled control', async () => {
    const { container } = await renderPage(
      <main>
        <label htmlFor="email">Email</label>
        <input id="email" />
      </main>
    );

    expect(await accessibilityViolations(container)).toEqual([]);
  });

  it('drops only the accepted rule on the accepted node, keeping every other finding', async () => {
    const { container } = await renderPage(
      <div>
        <input id="known" />
        <input id="other" />
      </div>
    );

    const violations = await accessibilityViolations(container, [
      { rule: 'label', nodeContains: 'id="known"', reason: 'test' },
    ]);

    expect(violations).toHaveLength(1);
    expect(violations[0]?.nodes).toEqual([expect.stringContaining('id="other"')]);
  });
});
