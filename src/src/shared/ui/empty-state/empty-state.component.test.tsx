// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { EmptyStateComponent } from './empty-state.component';

describe('EmptyStateComponent', () => {
  it('announces its description as a status message', () => {
    render(<EmptyStateComponent description="No users yet." />);

    expect(screen.getByRole('status')).toHaveTextContent('No users yet.');
  });

  it('renders a custom icon instead of the default one', () => {
    render(<EmptyStateComponent description="Nothing" icon={<span data-testid="custom-icon" />} />);

    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
  });
});
