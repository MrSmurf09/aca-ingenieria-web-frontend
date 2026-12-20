// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CollapseComponent } from './collapse.component';

const items = [{ key: 'one', label: 'Section one', children: <p>First body</p> }];

describe('CollapseComponent', () => {
  it('starts closed and opens a panel when its header is clicked', async () => {
    render(<CollapseComponent items={items} />);

    expect(screen.queryByText('First body')).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('Section one'));
    expect(screen.getByText('First body')).toBeInTheDocument();
  });

  it('renders panels listed in defaultActiveKey already open', () => {
    render(<CollapseComponent items={items} defaultActiveKey={['one']} />);

    expect(screen.getByText('First body')).toBeInTheDocument();
  });

  it('lets an explicit className replace the default one (spread order contract)', () => {
    const { container } = render(<CollapseComponent items={items} className="custom" />);

    expect(container.firstChild).toHaveClass('custom');
    expect(container.firstChild).not.toHaveClass('collapse');
  });
});
