import { useState } from 'react';
import Modal from './Modal.jsx';
import { TAGS, formatDuration, formatMoney } from '../utils/helpers.js';
import { validateActivity } from '../utils/validators.js';

const inputClass = 'mt-1 w-full rounded-md border border-line bg-card px-3 py-2';

// Shows one activity (view mode) and lets you add or edit it (edit mode).
// This file is loaded lazily from App.jsx, so it is not part of the first download.
export default function ActivityDetailModal({
  activity, // null when we are adding a new activity
  startInEditMode,
  defaultDayId,
  days,
  currency,
  onSave,
  onDelete,
  onClose,
}) {
  const [mode, setMode] = useState(startInEditMode || !activity ? 'edit' : 'view');
  const [draft, setDraft] = useState({
    title: activity?.title ?? '',
    notes: activity?.notes ?? '',
    duration: String(activity?.duration ?? 60),
    cost: String(activity?.cost ?? 0),
    tags: activity?.tags ?? [],
    dayId: activity?.dayId ?? defaultDayId,
  });
  const [errors, setErrors] = useState({});

  const dayName =
    days.find((day) => day.id === (activity?.dayId ?? draft.dayId))?.title ?? 'Unknown day';

  function setField(field, value) {
    setDraft((old) => ({ ...old, [field]: value }));
  }

  function toggleTag(tag) {
    setField(
      'tags',
      draft.tags.includes(tag) ? draft.tags.filter((t) => t !== tag) : [...draft.tags, tag],
    );
  }

  function handleSubmit(event) {
    event.preventDefault();
    const found = validateActivity(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    onSave({
      title: draft.title.trim(),
      notes: draft.notes.trim(),
      duration: Number(draft.duration),
      cost: Number(draft.cost),
      tags: draft.tags,
      dayId: draft.dayId,
    });
  }

  // ---------- View mode ----------
  if (mode === 'view') {
    return (
      <Modal titleId="activity-title" onClose={onClose} wide>
        <h2 id="activity-title" className="font-display text-2xl font-semibold">
          {activity.title}
        </h2>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          <dt className="text-muted">Day</dt>
          <dd>{dayName}</dd>
          <dt className="text-muted">Duration</dt>
          <dd>{formatDuration(activity.duration)}</dd>
          <dt className="text-muted">Estimated cost</dt>
          <dd>{formatMoney(activity.cost, currency)}</dd>
          <dt className="text-muted">Tags</dt>
          <dd>{activity.tags.length > 0 ? activity.tags.join(', ') : 'None'}</dd>
          <dt className="text-muted">Notes</dt>
          <dd className="whitespace-pre-wrap">{activity.notes || 'No notes.'}</dd>
          <dt className="text-muted">Last changed</dt>
          <dd>
            {new Date(activity.lastModifiedAt).toLocaleString()} (version {activity.version})
          </dd>
        </dl>
        <div className="mt-6 flex justify-between gap-3">
          <button
            type="button"
            onClick={() => onDelete(activity.id)}
            className="rounded-md border border-line px-4 py-2 font-medium text-danger hover:bg-danger-soft"
          >
            Delete
          </button>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className="rounded-md border border-line px-4 py-2 font-medium hover:bg-brand-soft"
            >
              Edit
            </button>
            <button
              type="button"
              data-autofocus
              onClick={onClose}
              className="rounded-md bg-brand px-4 py-2 font-medium text-on-brand"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  // ---------- Edit / Add mode ----------
  return (
    <Modal titleId="activity-title" onClose={onClose} wide>
      <h2 id="activity-title" className="font-display text-2xl font-semibold">
        {activity ? 'Edit activity' : 'Add activity'}
      </h2>
      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <div>
          <label htmlFor="field-title" className="font-medium">
            Title
          </label>
          <input
            id="field-title"
            data-autofocus
            value={draft.title}
            onChange={(event) => setField('title', event.target.value)}
            aria-invalid={errors.title ? 'true' : 'false'}
            aria-describedby={errors.title ? 'error-title' : undefined}
            className={inputClass}
          />
          {errors.title && (
            <p id="error-title" role="alert" className="mt-1 text-sm text-danger">
              {errors.title}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="field-notes" className="font-medium">
            Notes
          </label>
          <textarea
            id="field-notes"
            rows={3}
            value={draft.notes}
            onChange={(event) => setField('notes', event.target.value)}
            className={inputClass}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="field-duration" className="font-medium">
              Duration (minutes)
            </label>
            <input
              id="field-duration"
              type="number"
              value={draft.duration}
              onChange={(event) => setField('duration', event.target.value)}
              aria-invalid={errors.duration ? 'true' : 'false'}
              aria-describedby={errors.duration ? 'error-duration' : undefined}
              className={inputClass}
            />
            {errors.duration && (
              <p id="error-duration" role="alert" className="mt-1 text-sm text-danger">
                {errors.duration}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="field-cost" className="font-medium">
              Estimated cost (L.E.)
            </label>
            <input
              id="field-cost"
              type="number"
              step="0.01"
              value={draft.cost}
              onChange={(event) => setField('cost', event.target.value)}
              aria-invalid={errors.cost ? 'true' : 'false'}
              aria-describedby={errors.cost ? 'error-cost' : undefined}
              className={inputClass}
            />
            {errors.cost && (
              <p id="error-cost" role="alert" className="mt-1 text-sm text-danger">
                {errors.cost}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="field-day" className="font-medium">
              Day
            </label>
            <select
              id="field-day"
              value={draft.dayId}
              onChange={(event) => setField('dayId', event.target.value)}
              className={inputClass}
            >
              {days.map((day) => (
                <option key={day.id} value={day.id}>
                  {day.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset>
          <legend className="font-medium">Category tags</legend>
          <div className="mt-1 flex flex-wrap gap-3">
            {TAGS.map((tag) => (
              <label key={tag} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={draft.tags.includes(tag)}
                  onChange={() => toggleTag(tag)}
                />
                {tag}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={activity ? () => setMode('view') : onClose}
            className="rounded-md border border-line px-4 py-2 font-medium hover:bg-brand-soft"
          >
            Cancel
          </button>
          <button type="submit" className="rounded-md bg-brand px-4 py-2 font-medium text-on-brand">
            Save activity
          </button>
        </div>
      </form>
    </Modal>
  );
}
