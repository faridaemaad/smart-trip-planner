import { mockSettings } from '../mocks/handlers.js';

// Are we online? (the dev panel can also pretend to be offline)
export function isOnline() {
  return window.navigator.onLine && !mockSettings.offline;
}

// Sends one change to the server (which is faked by MSW).
// It never throws. It always returns { status: 'ok' | 'conflict' | 'error' | 'offline' }.
export async function sendMutation(mutation) {
  try {
    const response = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mutation),
    });
    if (response.ok) return { status: 'ok' };

    const body = await response.json().catch(() => ({}));
    if (response.status === 409) {
      return { status: 'conflict', serverVersion: body.serverVersion };
    }
    return { status: 'error', message: body.message ?? 'Server error' };
  } catch {
    // fetch itself failed = no network
    return { status: 'offline' };
  }
}
