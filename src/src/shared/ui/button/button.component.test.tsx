// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ButtonComponent } from './button.component';

describe('ButtonComponent', () => {
  it('renders its children', () => {
    render(<ButtonComponent>Save</ButtonComponent>);

    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  it('calls onClick when clicked', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(<ButtonComponent onClick={handleClick}>Save</ButtonComponent>);
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('is disabled when the disabled prop is passed', () => {
    render(<ButtonComponent disabled>Save</ButtonComponent>);

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('turns the height into a class and keeps the consumer className, with no inline style', () => {
    render(
      <ButtonComponent height="lg" className="login__form__button">
        Save
      </ButtonComponent>
    );

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveClass('login__form__button', 'control-height', 'control-height--lg');
    expect(button).not.toHaveAttribute('style');
  });
});
