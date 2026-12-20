// Features
import { MaintenanceGateComponent } from '@features/maintenance';

// Libraries
import { BrowserRouter } from 'react-router-dom';

// Routes
import { AppRoutes } from '../../routes/app.route';

// Styles
import './app.page.scss';

export const AppPage = () => {
  return (
    <div className="app">
      <MaintenanceGateComponent>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </MaintenanceGateComponent>
    </div>
  );
};
