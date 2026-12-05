// Saves and loads the trip in localStorage so the app works offline.
const TRIP_KEY = 'smart-trip-planner:trip';
const PREFS_KEY = 'smart-trip-planner:prefs';

function read(key) {
  try {
    const text = window.localStorage.getItem(key);
    return text ? JSON.parse(text) : null;
  } catch {
    return null; // broken JSON or storage blocked
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or disabled. The app still works in memory.
  }
}

export const loadTrip = () => read(TRIP_KEY);
export const saveTrip = (data) => write(TRIP_KEY, data);
export const loadPrefs = () => read(PREFS_KEY);
export const savePrefs = (prefs) => write(PREFS_KEY, prefs);

export function clearAll() {
  try {
    window.localStorage.removeItem(TRIP_KEY);
    window.localStorage.removeItem(PREFS_KEY);
  } catch {
    // ignore
  }
}
