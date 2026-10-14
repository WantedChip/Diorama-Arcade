// Suppress known Three.js r186 deprecation notices from @react-three/fiber internals
const originalWarn = console.warn;
console.warn = (...args: any[]) => {
  const msg = typeof args[0] === 'string' ? args[0] : '';
  if (
    msg.includes('Clock: This module has been deprecated') ||
    msg.includes('THREE.Clock: This module has been deprecated') ||
    msg.includes('PCFSoftShadowMap has been removed')
  ) {
    return;
  }
  originalWarn.apply(console, args);
};

import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
