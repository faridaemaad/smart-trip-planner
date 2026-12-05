import { memo, useState } from 'react';
import { formatDuration, formatMoney } from '../utils/helpers.js';

// React.memo = skip re-rendering when the props did not change.
// This works because the callback props are stable (useCallback in App.jsx)
// and the reducer keeps the same object for activities that were not edited.
function ActivityCard({ activity, currency, dayOptions, onOpen, onEdit, onDelete, onMove }) {
  const [isDragging, setIsDragging] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  function handleDragStart(event) {
    event.dataTransfer.setData('text/plain', activity.id);
    event.dataTransfer.effectAllowed = 'move';
    setIsDragging(true);
  }

  function handleDrop(event) {
    event.preventDefault();
    event.stopPropagation(); // do not let the column handle it too
    setIsDragOver(false);
    const draggedId = event.dataTransfer.getData('text/plain');
    // Dropping on a card = "put the dragged card right before this one"
    if (draggedId) onMove(draggedId, activity.dayId, activity.id);
  }

  return (
    <div
      role="presentation"
      draggable
      onDragStart={handleDragStart}
      onDragEnd={() => setIsDragging(false)}
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsDragOver(false);
      }}
      onDrop={handleDrop}
      className={`flex h-[120px] flex-col justify-between rounded-md border bg-card p-2 ${
        isDragOver ? 'border-t-4 border-brand' : 'border-line'
      } ${isDragging ? 'opacity-40' : ''}`}
    >
      <div>
        <button
          type="button"
          onClick={() => onOpen(activity.id)}
          className="block w-full truncate text-left font-semibold hover:underline"
        >
          {activity.title}
        </button>
        <p className="text-sm text-muted">
          {formatDuration(activity.duration)} · {formatMoney(activity.cost, currency)}
        </p>
        <ul className="mt-1 flex gap-1 overflow-hidden" aria-label="Tags">
          {activity.tags.map((tag) => (
            <li key={tag} className="rounded bg-brand-soft px-1.5 text-xs font-medium text-brand">
              {tag}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center gap-1 text-xs">
        <button
          type="button"
          onClick={() => onEdit(activity.id)}
          aria-label={`Edit ${activity.title}`}
          className="rounded border border-line px-2 py-1 hover:bg-brand-soft"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={() => onDelete(activity.id)}
          aria-label={`Delete ${activity.title}`}
          className="rounded border border-line px-2 py-1 text-danger hover:bg-danger-soft"
        >
          Delete
        </button>
        {/* Keyboard-friendly way to move a card to another day */}
        <select
          value={activity.dayId}
          onChange={(event) => onMove(activity.id, event.target.value, null)}
          aria-label={`Move ${activity.title} to another day`}
          className="ml-auto min-w-0 max-w-[110px] rounded border border-line bg-card px-1 py-1"
        >
          {dayOptions.map((day) => (
            <option key={day.id} value={day.id}>
              {day.title}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default memo(ActivityCard);
