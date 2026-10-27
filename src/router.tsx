import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ArcadeConsolePage from './pages/ArcadeConsolePage';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<ArcadeConsolePage />} />
      <Route path="/play/:gameId" element={<ArcadeConsolePage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
