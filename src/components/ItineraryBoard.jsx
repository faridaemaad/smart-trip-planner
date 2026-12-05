import { useEffect, useMemo } from 'react';
import DayColumn from './DayColumn.jsx';
import { filterActivities, groupByDay } from '../utils/helpers.js';

const NO_ACTIVITIES = []; // one shared empty array, so memoized columns see the same value

export default function ItineraryBoard({
  days,
  activities,
  filters,
  currency,
  announce,
  onAddActivity,
  onRenameDay,
  onArchiveDay,
  onRestoreDay,
  onOpen,
  onEdit,
  onDelete,
  onMove,
}) {
  const isFiltering = filters.q !== '' || filters.tags.length > 0;

  const shownDays = useMemo(() => days.filter((day) => !day.archived), [days]);
  const archivedDays = useMemo(() => days.filter((day) => day.archived), [days]);
  const dayOptions = useMemo(
    () => shownDays.map((day) => ({ id: day.id, title: day.title })),
    [shownDays],
  );

  // useMemo: filtering 500+ items only runs when the data or the filters change
  const filtered = useMemo(
    () => filterActivities(activities, filters.q, filters.tags),
    [activities, filters.q, filters.tags],
  );
  const allByDay = useMemo(() => groupByDay(activities), [activities]);
  const visibleByDay = useMemo(() => groupByDay(filtered), [filtered]);

  // Tell screen reader users how many results the filters found
  useEffect(() => {
    if (isFiltering) announce(`${filtered.length} activities match your filters.`);
  }, [isFiltering, filtered.length, announce]);

  if (shownDays.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line p-10 text-center text-muted">
        <p className="font-display text-xl text-ink">No days yet</p>
        <p>Use “Add day” in the toolbar to start planning your trip.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-start gap-4 overflow-x-auto pb-4">
        {shownDays.map((day) => (
          <DayColumn
            key={day.id}
            day={day}
            allActivities={allByDay[day.id] ?? NO_ACTIVITIES}
            visibleActivities={visibleByDay[day.id] ?? NO_ACTIVITIES}
            isFiltering={isFiltering}
            currency={currency}
            dayOptions={dayOptions}
            onAddActivity={onAddActivity}
            onRenameDay={onRenameDay}
            onArchiveDay={onArchiveDay}
            onOpen={onOpen}
            onEdit={onEdit}
            onDelete={onDelete}
            onMove={onMove}
          />
        ))}
      </div>

      {archivedDays.length > 0 && (
        <section aria-label="Archived days" className="mt-6">
          <h2 className="font-display text-lg font-semibold">Archived days</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {archivedDays.map((day) => (
              <li key={day.id}>
                <button
                  type="button"
                  onClick={() => onRestoreDay(day.id)}
                  aria-label={`Restore ${day.title}`}
                  className="rounded-md border border-line bg-card px-3 py-1 text-sm hover:bg-brand-soft"
                >
                  Restore {day.title}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
