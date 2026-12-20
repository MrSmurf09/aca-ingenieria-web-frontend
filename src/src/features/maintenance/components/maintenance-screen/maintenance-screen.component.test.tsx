// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MaintenanceScreenComponent } from './maintenance-screen.component';

describe('MaintenanceScreenComponent', () => {
  it('announces the maintenance as a status message', () => {
    render(<MaintenanceScreenComponent onRetry={vi.fn()} />);

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('asks for a new check when the retry button is pressed', () => {
    const onRetry = vi.fn();
    render(<MaintenanceScreenComponent onRetry={onRetry} />);

    fireEvent.click(screen.getByRole('button'));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
