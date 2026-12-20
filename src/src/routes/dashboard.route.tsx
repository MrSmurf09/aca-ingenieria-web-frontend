// Libraries
import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';

// Views - Pages
const HomePage = lazy(() =>
  import('../pages/home/home.page').then((module) => ({ default: module.HomePage }))
);

export const DashboardRoutes = () => {
  return (
    <Routes>
      <Route index element={<HomePage />} />
    </Routes>
  );
};
