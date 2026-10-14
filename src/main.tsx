import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

import './styles/theme.css';
import './styles/base.css';
import './styles/hub.css';
import './styles/game-host.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Failed to find root element with id "root".');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
