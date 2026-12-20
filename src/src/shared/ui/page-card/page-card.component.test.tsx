// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PageCardComponent } from './page-card.component';

describe('PageCardComponent', () => {
  it('renders its children inside the card', () => {
    render(<PageCardComponent>Content</PageCardComponent>);

    expect(screen.getByText('Content')).toHaveClass('page-card');
  });

  it('adds an extra className without dropping the card class', () => {
    render(<PageCardComponent className="users-list__card">Content</PageCardComponent>);

    expect(screen.getByText('Content')).toHaveClass('page-card', 'users-list__card');
  });

  it('forwards native attributes such as aria-label', () => {
    render(<PageCardComponent aria-label="Users">Content</PageCardComponent>);

    expect(screen.getByLabelText('Users')).toBeInTheDocument();
  });
});
