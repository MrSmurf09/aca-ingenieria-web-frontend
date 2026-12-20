// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TagComponent } from './tag.component';

describe('TagComponent', () => {
  it('renders its content with the default variant', () => {
    render(<TagComponent>Admin</TagComponent>);

    expect(screen.getByText('Admin')).toHaveClass('tag', 'tag--default');
  });

  it('applies the requested variant as a BEM modifier', () => {
    render(<TagComponent variant="success">Active</TagComponent>);

    expect(screen.getByText('Active')).toHaveClass('tag', 'tag--success');
  });

  it('adds an extra className without dropping the variant classes', () => {
    render(
      <TagComponent variant="danger" className="custom">
        Inactive
      </TagComponent>
    );

    expect(screen.getByText('Inactive')).toHaveClass('tag', 'tag--danger', 'custom');
  });
});
