# Smart Trip & Itinerary Planner

Offline-first trip planner built with React, Vite and Tailwind CSS (SW302, Assignment 3).

## Setup

```bash
npm install
npm run dev        # development server
npm run lint       # must show 0 errors
npm run build      # production build (shows the code-split chunks)
npm run preview    # serve the production build
```

The mock server (MSW) starts automatically, no backend is needed.

## Seeding the 500+ activity dataset

Open the app, scroll to **Developer tools** at the bottom and click **Load 500+ sample activities**
(confirm the dialog). It creates 520 activities spread over 7 columns, so every column is windowed.
The generator is `src/utils/seed.js`. **Reset all saved data** brings back the small default trip.

## Testing the mock server

In **Developer tools** you can switch on: HTTP 500 (the change is rolled back and a toast appears),
HTTP 409 (editing or moving a card opens the conflict dialog), and offline mode (changes go to a queue
and sync when you switch it off, when the browser fires `online`, or every 30 seconds).

## Keyboard shortcuts

Ctrl/Cmd+Z undo, Ctrl/Cmd+Y redo, Ctrl/Cmd+N new activity. Some browsers reserve Ctrl+N for "new window",
so Alt+N does the same thing. Shortcuts are ignored while typing in a field or while a dialog is open.
Each card also has a "Move to day" select for moving cards with the keyboard.

## Architecture & Engineering Trade-offs

**Component hierarchy.** `main.jsx` renders `App`, which wraps everything in `ErrorBoundary` and `TripProvider`. Inside, a `Workspace` component owns UI-only state with `useState`: theme, display currency, and which dialog is open. It renders `Header`, `Toolbar` and `ItineraryBoard`, which renders one `DayColumn` per day, which renders `ActivityCard`s. `ActivityDetailModal` and `ConflictModal` are loaded with `React.lazy` inside `Suspense`, so they stay out of the first bundle. Keeping transient UI state out of the context means opening a dialog never re-renders the whole trip.

**State.** All trip data lives in one `useReducer` inside `TripProvider`. `applyAction` is a pure function for data changes, and `tripReducer` wraps it with undo/redo history (`past`, `present`, `future`, capped at 50) and the offline `queue`. IDs (UUID v4) and timestamps are created before dispatch, so the reducer stays pure. Every day and activity carries `version` and `lastModifiedAt`. Data is saved to localStorage on every change, so the app loads and works fully offline. I chose localStorage over IndexedDB because the data is small and reads are synchronous, which keeps hydration simple.

**URL synchronization.** `useUrlFilters` keeps `?q=` and `?tag=` in sync with the address bar through `URLSearchParams`. Filters are not part of the saved trip, so refreshing or sharing a link restores the view without touching stored data. I used `replaceState` so typing in the search box does not fill the back-button history. The trade-off is that back does not step through earlier searches.

**Optimistic updates and rollback.** `mutate` takes a snapshot of the current state, dispatches the change immediately, then sends it to the MSW handler. Totals are derived with `useMemo`, so they update instantly and revert automatically. On HTTP 500 the provider dispatches `ROLLBACK` with the snapshot and shows a Toast. On 409 it opens `ConflictModal` comparing the local draft with the server copy; "Keep My Version" resends with a higher version (Last-Write-Wins), and "Use Server Version" replaces the local card. Offline changes go to the queue and are flushed by the `online` event and a 30-second timer. The trade-off is that snapshot rollback would also discard a second edit made while the first request was still in flight. A per-mutation inverse would fix that but is more complex.

**Performance.** Columns with more than 30 cards use custom windowing: all rows have a fixed height, so I compute the visible range from `scrollTop` and render only those rows plus a small overscan. `ActivityCard` is wrapped in `React.memo`, callbacks are stable through `useCallback`, `DayColumn` uses a custom comparison, and the reducer keeps the same object for unchanged cards. Filtering and daily totals are memoized. Fixed-height rows make windowing simple but mean long titles are truncated rather than wrapped.

**A UI debugging challenge.** axe-core reported a `label-content-name-mismatch` violation on the `InlineEditor` buttons. I had added an `aria-label` that did not contain the visible text, so voice-control users saying the visible name could not activate the button. I removed the `aria-label` and added a screen-reader-only hint inside the button. The visible text is now part of the accessible name, and the violation disappeared.
