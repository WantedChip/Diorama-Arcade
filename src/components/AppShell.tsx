import React, { createContext, useContext, useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import NavBar from './NavBar';
import Footer from './Footer';
import { useHubStore } from '../hub/store';

interface AppShellContextValue {
  isGameActive: boolean;
  setGameActive: (active: boolean) => void;
}

const AppShellContext = createContext<AppShellContextValue>({
  isGameActive: false,
  setGameActive: () => {},
});

export const useAppShell = () => useContext(AppShellContext);

export const AppShell: React.FC = () => {
  const [isGameActive, setGameActive] = useState(false);
  const location = useLocation();
  const reducedMotion = useHubStore((state) => state.settings.reducedMotion);
  const colorblindAssist = useHubStore((state) => state.settings.colorblindAssist);

  // Synchronize accessibility attributes to html root
  useEffect(() => {
    if (reducedMotion) {
      document.documentElement.setAttribute('data-reduced-motion', 'true');
    } else {
      document.documentElement.removeAttribute('data-reduced-motion');
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (colorblindAssist) {
      document.documentElement.setAttribute('data-colorblind-assist', 'true');
    } else {
      document.documentElement.removeAttribute('data-colorblind-assist');
    }
  }, [colorblindAssist]);

  // Synchronize body class for game active overflow suppression
  useEffect(() => {
    if (isGameActive) {
      document.body.classList.add('game-active');
    } else {
      document.body.classList.remove('game-active');
    }
    return () => {
      document.body.classList.remove('game-active');
    };
  }, [isGameActive]);

  // When navigating away from /play/:gameId, guarantee game active is reset
  useEffect(() => {
    if (!location.pathname.startsWith('/play/')) {
      setGameActive(false);
    }
  }, [location.pathname]);

  return (
    <AppShellContext.Provider value={{ isGameActive, setGameActive }}>
      <div className={`hub-root ${isGameActive ? 'game-mode' : ''}`}>
        {!isGameActive && <NavBar />}
        <main className={isGameActive ? 'game-viewport-wrap' : 'hub-main'}>
          <Outlet />
        </main>
        {!isGameActive && <Footer />}
      </div>
    </AppShellContext.Provider>
  );
};
export default AppShell;
