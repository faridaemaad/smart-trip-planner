# Performance analysis (500+ activities)

TODO (you must do this yourself, the numbers have to be yours):

1. `npm run build && npm run preview`, open the app, Developer tools -> "Load 500+ sample activities".
2. Chrome DevTools -> Performance (or React Profiler) -> record while you: scroll a column, type in the
   search box, and edit one card.
3. Save the screenshot here as `docs/profiler.png`.
4. Write 150-250 words below: what was slow, what you changed, and the result.

Hints about what is already optimized in the code (check these in the Profiler to prove it):
- Columns with more than 30 cards render only the visible rows (custom windowing in DayColumn.jsx).
- `ActivityCard` is wrapped in `React.memo`, and `DayColumn` uses `memo` with a custom comparison.
- Callbacks passed down are stable (`useCallback`) and the reducer keeps the same object for cards that did not change.
- Filtering and daily totals use `useMemo`.
