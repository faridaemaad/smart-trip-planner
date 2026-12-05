import { TAGS } from '../utils/helpers.js';

export default function Toolbar({
  filters,
  onQueryChange,
  onToggleTag,
  onClear,
  onAddActivity,
  onAddDay,
}) {
  const hasFilters = filters.q !== '' || filters.tags.length > 0;

  return (
    <section aria-label="Search and filters" className="mx-auto max-w-[1600px] px-4 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2">
          <span className="font-medium">Search</span>
          <input
            type="search"
            value={filters.q}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="museum, lunch..."
            className="w-56 rounded-md border border-line bg-card px-3 py-1.5"
          />
        </label>

        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
          {TAGS.map((tag) => {
            const isOn = filters.tags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={isOn}
                onClick={() => onToggleTag(tag)}
                className={`rounded-full border px-3 py-1 text-sm font-medium ${
                  isOn
                    ? 'border-brand bg-brand text-on-brand'
                    : 'border-line bg-card hover:bg-brand-soft'
                }`}
              >
                {tag}
              </button>
            );
          })}
          {hasFilters && (
            <button type="button" onClick={onClear} className="px-2 text-sm underline">
              Clear filters
            </button>
          )}
        </div>

        <div className="ml-auto flex gap-2">
          <button
            type="button"
            onClick={onAddDay}
            className="rounded-md border border-line px-3 py-1.5 text-sm font-medium hover:bg-brand-soft"
          >
            Add day
          </button>
          <button
            type="button"
            onClick={onAddActivity}
            aria-keyshortcuts="Control+N Alt+N"
            className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-on-brand hover:opacity-90"
          >
            Add activity (Ctrl+N)
          </button>
        </div>
      </div>
    </section>
  );
}
