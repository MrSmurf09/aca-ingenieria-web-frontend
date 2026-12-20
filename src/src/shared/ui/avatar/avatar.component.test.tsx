// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AvatarComponent } from './avatar.component';
import { getInitials } from './avatar.util';

describe('getInitials', () => {
  it('takes the first letter of the first and the last word', () => {
    expect(getInitials('Ada Lovelace')).toBe('AL');
    expect(getInitials('  augusta ada king  ')).toBe('AK');
  });

  it('uses a single letter for a single word and nothing for an empty name', () => {
    expect(getInitials('Ada')).toBe('A');
    expect(getInitials('')).toBe('');
    expect(getInitials(undefined)).toBe('');
  });
});

describe('AvatarComponent', () => {
  it('renders the initials and exposes the full name as its accessible label', () => {
    render(<AvatarComponent name="Ada Lovelace" />);

    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toHaveTextContent('AL');
  });

  it('applies the size modifier class', () => {
    render(<AvatarComponent name="Ada" size={80} />);

    const avatar = screen.getByRole('img', { name: 'Ada' });
    expect(avatar).toHaveClass('avatar--size-80');
  });

  it('lets explicit props override the internal defaultProps (spread order contract)', () => {
    render(<AvatarComponent name="Ada" className="custom" />);

    const avatar = screen.getByRole('img', { name: 'Ada' });
    expect(avatar).toHaveClass('custom');
    expect(avatar).not.toHaveClass('avatar');
  });

  describe('with a photo', () => {
    it('shows the photo instead of the initials, keeping the accessible name (AC6)', () => {
      const { container } = render(<AvatarComponent name="Ada Lovelace" src="blob:photo" />);

      const avatar = screen.getByRole('img', { name: 'Ada Lovelace' });
      expect(container.querySelector('img')).toHaveAttribute('src', 'blob:photo');
      expect(avatar).not.toHaveTextContent('AL');
    });

    it('falls back to the initials when the photo fails to load, with no broken image (AC6)', () => {
      const { container } = render(<AvatarComponent name="Ada Lovelace" src="blob:broken" />);

      fireEvent.error(container.querySelector('img')!);

      expect(container.querySelector('img')).toBeNull();
      expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toHaveTextContent('AL');
    });

    it('tries the new photo when the source changes after a failure', () => {
      const { container, rerender } = render(<AvatarComponent name="Ada" src="blob:broken" />);
      fireEvent.error(container.querySelector('img')!);

      rerender(<AvatarComponent name="Ada" src="blob:fixed" />);

      expect(container.querySelector('img')).toHaveAttribute('src', 'blob:fixed');
    });

    it('shows the initials when there is no source', () => {
      const { container } = render(<AvatarComponent name="Ada Lovelace" />);

      expect(container.querySelector('img')).toBeNull();
    });
  });
});
