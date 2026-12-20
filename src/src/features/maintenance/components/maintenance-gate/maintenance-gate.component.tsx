// Components
import { MaintenanceScreenComponent } from '../maintenance-screen/maintenance-screen.component';

// Features
import { useMaintenance } from '../../lib/maintenance.hooks';

// Infrastructures
import { MaintenanceInfrastructure } from '@shared/lib/infrastructure/maintenance.infrastructure';

// Libraries
import { useCallback, useEffect, useRef, useState } from 'react';

// Types
import type { MaintenanceGateComponentProps } from './maintenance-gate.component.type';

// Shows the maintenance screen instead of the app while the backend is closed, and brings the app back as soon as
// the backend answers again: on the retry button and, without the user doing anything, on a timer.
export const MaintenanceGateComponent = (props: MaintenanceGateComponentProps) => {
  const { children } = props;
  const { active, retryAfterSeconds } = useMaintenance();
  const [isRetrying, setIsRetrying] = useState(false);
  const isChecking = useRef(false);

  const checkBackend = useCallback(async () => {
    if (isChecking.current) return;
    isChecking.current = true;
    setIsRetrying(true);
    try {
      if (await MaintenanceInfrastructure.isBackendAvailable()) MaintenanceInfrastructure.clear();
    } finally {
      isChecking.current = false;
      setIsRetrying(false);
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    const seconds = MaintenanceInfrastructure.getCheckIntervalSeconds(retryAfterSeconds);
    const timer = window.setInterval(() => void checkBackend(), seconds * 1000);
    return () => window.clearInterval(timer);
  }, [active, retryAfterSeconds, checkBackend]);

  if (!active) return children;

  return <MaintenanceScreenComponent isRetrying={isRetrying} onRetry={() => void checkBackend()} />;
};
