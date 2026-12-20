// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { BreadcrumbComponent } from './breadcrumb.component';

const items = [{ title: 'Home' }, { title: 'Profile' }];

describe('BreadcrumbComponent', () => {
  it('renders every item with the ">" separator', () => {
    render(<BreadcrumbComponent items={items} />);

    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Profile')).toBeInTheDocument();
    expect(screen.getByText('>')).toBeInTheDocument();
  });

  it('fires the onClick of an earlier item', async () => {
    const onClick = vi.fn();
    render(<BreadcrumbComponent items={[{ title: 'Home', onClick }, { title: 'Profile' }]} />);

    await userEvent.click(screen.getByText('Home'));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it('carries the .breadcrumb class its stylesheet targets', () => {
    const { container } = render(<BreadcrumbComponent items={items} />);

    expect(container.querySelector('.breadcrumb.ant-breadcrumb')).toBeInTheDocument();
  });

  it('keeps the base class when a page adds its own', () => {
    const { container } = render(
      <BreadcrumbComponent items={items} className="page__breadcrumb" />
    );

    expect(container.firstChild).toHaveClass('breadcrumb', 'page__breadcrumb');
  });
});
