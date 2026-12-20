// Libraries
import { useSyncExternalStore } from 'react';

// Infrastructures
import { MaintenanceInfrastructure } from '@shared/lib/infrastructure/maintenance.infrastructure';

// Whether the backend is closed for maintenance, as reported by the HTTP layer.
export const useMaintenance = () =>
  useSyncExternalStore(MaintenanceInfrastructure.subscribe, MaintenanceInfrastructure.getSnapshot);
