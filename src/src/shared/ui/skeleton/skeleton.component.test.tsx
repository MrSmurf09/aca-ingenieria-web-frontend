// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SkeletonComponent } from './skeleton.component';

describe('SkeletonComponent', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('draws nothing until the delay passes, so a fast request never flashes a placeholder', () => {
    render(<SkeletonComponent variant="table" />);
    expect(screen.queryByRole('status')).toBeNull();

    act(() => vi.advanceTimersByTime(299));
    expect(screen.queryByRole('status')).toBeNull();

    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('draws at once when the delay is 0', () => {
    render(<SkeletonComponent variant="form" delayMs={0} />);
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('marks the container busy, announces once and hides the shapes from assistive technology', () => {
    const { container } = render(<SkeletonComponent variant="detail" delayMs={0} />);

    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(container.querySelector('.skeleton__shapes')?.getAttribute('aria-hidden')).toBe('true');
  });

  it.each([
    ['table', '.skeleton__row', 4],
    ['cards', '.skeleton__card', 3],
    ['form', '.skeleton__field', 3],
  ] as const)('draws `rows` shapes in the %s variant', (variant, selector, expected) => {
    const { container } = render(<SkeletonComponent variant={variant} rows={3} delayMs={0} />);

    // The table has one extra row for the header.
    expect(container.querySelectorAll(selector)).toHaveLength(expected);
  });

  it('keeps the caller className next to the variant class', () => {
    const { container } = render(
      <SkeletonComponent variant="cards" delayMs={0} className="users-list__skeleton" />
    );
    expect(container.firstElementChild?.className).toBe(
      'skeleton skeleton--cards users-list__skeleton'
    );
  });
});
