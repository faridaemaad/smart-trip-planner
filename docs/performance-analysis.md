# Performance analysis (500+ activities)

![Chrome Performance recording with 500+ activities](profiler.png)

I loaded 500+ activities with the in-app "Load 500+ sample activities" button and recorded the production build
(`npm run preview`) in Chrome Performance for about 22.7 seconds. I scrolled a long column, typed `lunch` into the search box, and edited a card.

The summary shows 696 ms of scripting, 509 ms of rendering and 550 ms of painting. System time was 777 ms. Most of
the 22.7 seconds was idle time. The Interaction to Next Paint (INP) was 35 ms, under Google's 200 ms "good" limit.

The main bottleneck is the search box: each typed letter changes the filter, so every column re-filters its cards
and the page repaints, which is visible as one burst of activity per keystroke in the Main track. I reduced this cost
with four changes. Columns with more than 30 cards render only the visible rows (custom windowing with a fixed row
height). `ActivityCard` is wrapped in `React.memo`,
and the callbacks passed to it are stable through `useCallback`. `DayColumn` uses a custom comparison, so a sibling
column does not re-render when another column changes. Filtering and daily totals use `useMemo`, so they only
recalculate when the data or the filters change.

I did not record a "before" version without these optimizations, so I cannot give a percentage improvement. A
debounce on the search input would be the next step to reduce the work per keystroke.
