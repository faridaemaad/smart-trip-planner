import { memo, useMemo, useState } from 'react';
import ActivityCard from './ActivityCard.jsx';
import InlineEditor from './InlineEditor.jsx';
import {
  OVERPACKED_MINUTES,
  VIRTUALIZE_AFTER,
  formatDuration,
  formatMoney,
  getDayTotals,
  sameList,
} from '../utils/helpers.js';
import { validateName } from '../utils/validators.js';

// Windowing settings: every row has the same height, so we can calculate what is on screen.
const ROW_HEIGHT = 128;
const VIEWPORT_HEIGHT = 560;
const OVERSCAN = 4; // extra rows above and below so scrolling feels smooth

function DayColumn({
  day,
  allActivities,
  visibleActivities,
  isFiltering,
  currency,
  dayOptions,
  onAddActivity,
  onRenameDay,
  onArchiveDay,
  onOpen,
  onEdit,
  onDelete,
  onMove,
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [firstRow, setFirstRow] = useState(0);

  // Daily totals (duration + cost). Recalculated only when this day's activities change.
  const totals = useMemo(() => getDayTotals(allActivities), [allActivities]);
  const isOverpacked = !day.isUnscheduled && totals.minutes > OVERPACKED_MINUTES;

  // Virtualization: only render the rows that are visible in the scroll box.
  const isVirtual = visibleActivities.length > VIRTUALIZE_AFTER;
  let start = 0;
  let end = visibleActivities.length;
  if (isVirtual) {
    start = Math.max(0, firstRow - OVERSCAN);
    end = Math.min(
      visibleActivities.length,
      firstRow + Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + OVERSCAN,
    );
  }
  const rowsToRender = visibleActivities.slice(start, end);

  function handleDrop(event) {
    event.preventDefault();
    setIsDragOver(false);
    const draggedId = event.dataTransfer.getData('text/plain');
    if (draggedId) onMove(draggedId, day.id, null); // null = put it at the end
  }

  return (
    <div
      role="presentation"
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsDragOver(false);
      }}
      onDrop={handleDrop}
      className={`w-80 shrink-0 rounded-lg border-2 p-3 ${
        isDragOver ? 'border-dashed border-brand bg-brand-soft' : 'border-line bg-page'
      }`}
    >
      <header className="mb-3">
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">
            <InlineEditor
              value={day.title}
              label="day name"
              validate={validateName}
              onSave={(title) => onRenameDay(day.id, title)}
            />
          </h2>
          <button
            type="button"
            onClick={() => onArchiveDay(day.id)}
            aria-label={`Archive ${day.title}`}
            className="rounded border border-line px-2 py-1 text-xs hover:bg-brand-soft"
          >
            Archive
          </button>
        </div>

        <p className="mt-1 text-sm text-muted">
          {formatDuration(totals.minutes)} · {formatMoney(totals.cost, currency)}
        </p>
        {isFiltering && (
          <p className="text-sm text-muted">
            Showing {visibleActivities.length} of {allActivities.length}
          </p>
        )}
        {isOverpacked && (
          <p className="mt-1 inline-flex items-center gap-1 rounded bg-warn-soft px-2 py-0.5 text-sm font-semibold text-warn">
            <span aria-hidden="true">⚠</span> Overpacked Day
            <span className="sr-only">: more than 12 hours of activities are scheduled</span>
          </p>
        )}

        <button
          type="button"
          onClick={() => onAddActivity(day.id)}
          aria-label={`Add activity to ${day.title}`}
          className="mt-2 w-full rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-on-brand hover:opacity-90"
        >
          + Add activity
        </button>
      </header>

      {allActivities.length === 0 && (
        <p className="rounded-md border border-dashed border-line p-4 text-center text-sm text-muted">
          Nothing here yet. Add an activity or drop a card on this column.
        </p>
      )}
      {allActivities.length > 0 && visibleActivities.length === 0 && (
        <p className="rounded-md border border-dashed border-line p-4 text-center text-sm text-muted">
          No activities match your filters.
        </p>
      )}

      <div
        className={isVirtual ? 'overflow-y-auto' : ''}
        style={isVirtual ? { height: VIEWPORT_HEIGHT } : undefined}
        onScroll={
          isVirtual
            ? (event) => setFirstRow(Math.floor(event.currentTarget.scrollTop / ROW_HEIGHT))
            : undefined
        }
      >
        <ul
          style={
            isVirtual
              ? {
                  paddingTop: start * ROW_HEIGHT,
                  paddingBottom: (visibleActivities.length - end) * ROW_HEIGHT,
                }
              : undefined
          }
        >
          {rowsToRender.map((activity) => (
            <li key={activity.id} style={{ height: ROW_HEIGHT }}>
              <ActivityCard
                activity={activity}
                currency={currency}
                dayOptions={dayOptions}
                onOpen={onOpen}
                onEdit={onEdit}
                onDelete={onDelete}
                onMove={onMove}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// Custom memo check: re-render only if something REAL changed for this column.
// (Arrays are compared item by item, because the board creates new array objects each time.)
function propsAreEqual(previous, next) {
  return Object.keys(next).every((key) => {
    if (key === 'allActivities' || key === 'visibleActivities') {
      return sameList(previous[key], next[key]);
    }
    return previous[key] === next[key];
  });
}

export default memo(DayColumn, propsAreEqual);
