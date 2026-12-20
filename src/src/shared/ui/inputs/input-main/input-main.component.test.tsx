// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InputMainComponent } from './input-main.component';

describe('InputMainComponent', () => {
  it('renders with the given placeholder', () => {
    render(<InputMainComponent placeholder="Email" />);

    expect(screen.getByPlaceholderText('Email')).toBeInTheDocument();
  });

  it('calls onChange with the typed value', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(<InputMainComponent placeholder="Email" value="" onChange={handleChange} />);
    await user.type(screen.getByPlaceholderText('Email'), 'a');

    expect(handleChange).toHaveBeenCalled();
    expect(handleChange.mock.calls[0]?.[0]?.target.value).toBe('a');
  });

  it('keeps its own class next to the consumer className and the height class, with no inline style', () => {
    render(<InputMainComponent placeholder="Email" height="md" className="users-list__search" />);

    const input = screen.getByPlaceholderText('Email');
    expect(input).toHaveClass('input-main', 'users-list__search', 'control-height--md');
    expect(input).not.toHaveAttribute('style');
  });
});
