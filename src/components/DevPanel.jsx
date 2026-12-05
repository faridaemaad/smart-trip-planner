import { useState } from 'react';
import { mockSettings } from '../mocks/handlers.js';

// A small panel to test the mock server: errors, conflicts, offline mode, and sample data.
export default function DevPanel({ onSeed, onReset }) {
  const [settings, setSettings] = useState({ ...mockSettings });

  function change(key, value) {
    mockSettings[key] = value;
    setSettings({ ...mockSettings });
    // Going back online should start a sync, just like the real browser event.
    if (key === 'offline' && !value) window.dispatchEvent(new Event('online'));
  }

  const toggles = [
    ['fail500', 'Server returns HTTP 500 (changes are rolled back)'],
    ['conflict409', 'Server returns HTTP 409 (version conflict on edit / move)'],
    ['offline', 'Pretend to be offline (changes are queued)'],
  ];

  return (
    <aside aria-label="Developer tools" className="mx-auto mt-8 max-w-[1600px] px-4 pb-10">
      <details>
        <summary className="cursor-pointer font-medium">Developer tools</summary>
        <div className="mt-3 grid gap-4 rounded-lg border border-line bg-card p-4 md:grid-cols-2">
          <fieldset>
            <legend className="font-semibold">Mock server (MSW)</legend>
            {toggles.map(([key, text]) => (
              <label key={key} className="mt-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings[key]}
                  onChange={(event) => change(key, event.target.checked)}
                />
                {text}
              </label>
            ))}
            <label className="mt-3 flex items-center gap-2">
              Network delay
              <select
                value={settings.latency}
                onChange={(event) => change('latency', Number(event.target.value))}
                className="rounded border border-line bg-card px-2 py-1"
              >
                <option value={0}>0 ms</option>
                <option value={700}>700 ms</option>
                <option value={2000}>2000 ms</option>
              </select>
            </label>
          </fieldset>

          <div className="flex flex-col items-start gap-2">
            <p className="font-semibold">Data</p>
            <button
              type="button"
              onClick={onSeed}
              className="rounded-md border border-line px-3 py-1.5 hover:bg-brand-soft"
            >
              Load 500+ sample activities
            </button>
            <button
              type="button"
              onClick={onReset}
              className="rounded-md border border-line px-3 py-1.5 text-danger hover:bg-danger-soft"
            >
              Reset all saved data
            </button>
          </div>
        </div>
      </details>
    </aside>
  );
}
