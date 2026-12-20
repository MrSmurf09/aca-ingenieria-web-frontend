// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { MaintenanceInfrastructure } from '@shared/lib/infrastructure/maintenance.infrastructure';
import { MaintenanceGateComponent } from './maintenance-gate.component';

const renderGate = () =>
  render(
    <MaintenanceGateComponent>
      <p>app content</p>
    </MaintenanceGateComponent>
  );

const CurrentPath = () => <p>{useLocation().pathname}</p>;

describe('MaintenanceGateComponent', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    act(() => MaintenanceInfrastructure.clear());
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('renders the app while the backend is open', () => {
    renderGate();

    expect(screen.getByText('app content')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('replaces the app with the maintenance screen when the backend reports it', () => {
    renderGate();

    act(() => MaintenanceInfrastructure.activate(120));

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText('app content')).not.toBeInTheDocument();
  });

  it('brings the app back when the retry finds the backend serving', async () => {
    vi.spyOn(MaintenanceInfrastructure, 'isBackendAvailable').mockResolvedValue(true);
    renderGate();
    act(() => MaintenanceInfrastructure.activate(null));

    await act(async () => {
      fireEvent.click(screen.getByRole('button'));
    });

    expect(screen.getByText('app content')).toBeInTheDocument();
  });

  it('returns to the route the user was on, without reloading the page', async () => {
    window.history.pushState({}, '', '/admin/users');
    vi.spyOn(MaintenanceInfrastructure, 'isBackendAvailable').mockResolvedValue(true);
    render(
      <MaintenanceGateComponent>
        <BrowserRouter>
          <CurrentPath />
        </BrowserRouter>
      </MaintenanceGateComponent>
    );
    act(() => MaintenanceInfrastructure.activate(null));

    await act(async () => {
      fireEvent.click(screen.getByRole('button'));
    });

    expect(screen.getByText('/admin/users')).toBeInTheDocument();
  });

  it('stays on the maintenance screen when the retry finds it still closed', async () => {
    vi.spyOn(MaintenanceInfrastructure, 'isBackendAvailable').mockResolvedValue(false);
    renderGate();
    act(() => MaintenanceInfrastructure.activate(null));

    await act(async () => {
      fireEvent.click(screen.getByRole('button'));
    });

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeEnabled();
  });

  it('checks again by itself and brings the app back without any click', async () => {
    const probe = vi
      .spyOn(MaintenanceInfrastructure, 'isBackendAvailable')
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    renderGate();
    act(() => MaintenanceInfrastructure.activate(30));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(probe).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(probe).toHaveBeenCalledTimes(2);
    expect(screen.getByText('app content')).toBeInTheDocument();
  });

  it('does not check while the backend is open', async () => {
    const probe = vi.spyOn(MaintenanceInfrastructure, 'isBackendAvailable');
    renderGate();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(120_000);
    });

    expect(probe).not.toHaveBeenCalled();
  });
});
