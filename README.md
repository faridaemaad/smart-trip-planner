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

TODO: write 400-600 words in your own words. Notes to start from (see the code for each point):

- **Component hierarchy:** `App` owns toasts and wraps everything in `ErrorBoundary` and `TripProvider`.
  `Workspace` (inside App.jsx) owns UI-only state (theme, currency, open dialogs). It renders Header,
  Toolbar, `ItineraryBoard` -> `DayColumn` -> `ActivityCard`, and lazy-loads the two modals.
- **State:** one `useReducer` in `TripProvider`. `applyAction` is a pure function for data changes and
  `tripReducer` adds history (`past` / `present` / `future`) and the offline `queue` around it.
  IDs and timestamps are created before dispatch so the reducer stays pure.
- **URL sync:** `useUrlFilters` keeps `?q=` and `?tag=` in the address bar. Filters are not part of the
  saved trip. Trade-off: `replaceState` is used, so typing does not fill the back-button history.
- **Optimistic rollback:** `mutate` saves a snapshot, dispatches the change, then sends it to MSW.
  On 500 it dispatches `ROLLBACK` with the snapshot (totals are derived, so they revert too).
  Trade-off: a snapshot rollback would also drop a second edit made during the request.
  Undo/redo is local only and is not sent to the server.
- **Performance:** windowing for columns over 30 cards, `memo` + stable callbacks, `useMemo` for filters
  and totals, lazy modals (see `docs/build-output.txt`).
- **A debugging challenge:** describe one real problem you solved (see docs/axe-report.md for the
  axe issues that were found and fixed).
