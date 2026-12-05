import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { worker } from './mocks/browser.js';
import './index.css';

async function start() {
  // Start the mock server first, so the very first request is already intercepted.
  try {
    await worker.start({ onUnhandledRequest: 'bypass', quiet: true });
  } catch (error) {
    console.warn('Mock server could not start:', error);
  }

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

start();
