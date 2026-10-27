import React, { useEffect } from 'react';
import { HashRouter } from 'react-router-dom';
import AppRoutes from './router';
import { useHubStore } from './hub/store';

export const App: React.FC = () => {
  const reducedMotion = useHubStore((state) => state.settings.reducedMotion);
  const theme = useHubStore((state) => state.settings.theme || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (reducedMotion) {
      document.documentElement.setAttribute('data-reduced-motion', 'true');
    } else {
      document.documentElement.removeAttribute('data-reduced-motion');
    }
  }, [reducedMotion]);

  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  );
};

export default App;
