// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PasswordRequirementsComponent } from './password-requirements.component';

const ITEMS = [
  { key: 'length', label: 'Rule one', met: true },
  { key: 'number', label: 'Rule two', met: false },
];

describe('PasswordRequirementsComponent', () => {
  it('shows every rule with its title and marks only the met ones', () => {
    render(<PasswordRequirementsComponent title="Your password needs" items={ITEMS} />);

    expect(screen.getByText('Your password needs')).toBeTruthy();
    const [first, second] = screen.getAllByRole('listitem');
    expect(first?.className).toContain('password-requirements__item--met');
    expect(second?.className).not.toContain('password-requirements__item--met');
  });

  it('tells screen readers whether each rule is met, since the circle is only visual', () => {
    render(<PasswordRequirementsComponent items={ITEMS} />);

    const [first, second] = screen.getAllByRole('listitem');
    expect(first?.textContent).toContain('Rule one');
    expect(first?.querySelector('.password-requirements__state')?.textContent).not.toBe(
      second?.querySelector('.password-requirements__state')?.textContent
    );
    expect(first?.querySelector('[aria-hidden="true"]')).toBeTruthy();
  });
});
