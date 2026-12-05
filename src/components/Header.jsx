import InlineEditor from './InlineEditor.jsx';
import { CURRENCIES, convertFromLE, convertToLE, formatMoney } from '../utils/helpers.js';
import { validateBudget, validateName } from '../utils/validators.js';

const buttonClass =
  'rounded-md border border-line px-3 py-1.5 text-sm font-medium hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-50';

export default function Header({
  tripName,
  budget,
  spend,
  scheduledCount,
  currency,
  theme,
  pendingCount,
  canUndo,
  canRedo,
  onRenameTrip,
  onSetBudget,
  onCurrencyChange,
  onToggleTheme,
  onUndo,
  onRedo,
  onSyncNow,
}) {
  const percent = budget > 0 ? Math.min(100, Math.round((spend / budget) * 100)) : 0;
  const isOver = spend > budget;
  const isNear = !isOver && budget > 0 && spend / budget >= 0.9;

  let budgetMessage = `${formatMoney(budget - spend, currency)} left`;
  if (isOver) budgetMessage = `Over budget by ${formatMoney(spend - budget, currency)}`;
  else if (isNear) budgetMessage = `Almost at your budget. ${budgetMessage}`;

  return (
    <header className="border-b border-line bg-card">
      <div className="mx-auto max-w-[1600px] px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl font-semibold">
            <InlineEditor
              value={tripName}
              label="trip name"
              validate={validateName}
              onSave={onRenameTrip}
            />
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onUndo} disabled={!canUndo} className={buttonClass}>
              Undo
            </button>
            <button type="button" onClick={onRedo} disabled={!canRedo} className={buttonClass}>
              Redo
            </button>
            <label className="flex items-center gap-2 text-sm">
              Currency
              <select
                value={currency}
                onChange={(event) => onCurrencyChange(event.target.value)}
                className="rounded-md border border-line bg-card px-2 py-1.5"
              >
                {CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-pressed={theme === 'dark'}
              className={buttonClass}
            >
              {theme === 'dark' ? 'Dark theme: on' : 'Dark theme: off'}
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-[2fr_1fr]">
          <div>
            <p className="flex flex-wrap items-center gap-x-2">
              <span>
                Spent <strong>{formatMoney(spend, currency)}</strong> of
              </span>
              <InlineEditor
                value={convertFromLE(budget, currency).toFixed(2)}
                label={`budget in ${currency}`}
                type="number"
                validate={validateBudget}
                display={<strong>{formatMoney(budget, currency)}</strong>}
                onSave={(value) => onSetBudget(convertToLE(Number(value), currency))}
              />
            </p>
            <div
              role="progressbar"
              aria-label="Budget used"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="mt-2 h-3 w-full overflow-hidden rounded-full bg-brand-soft"
            >
              <div
                className={`h-full ${isOver ? 'bg-danger' : 'bg-brand'}`}
                style={{ width: `${percent}%` }}
              />
            </div>
            {/* aria-live: screen readers hear budget warnings when they change */}
            <p
              aria-live="polite"
              className={`mt-1 text-sm font-medium ${isOver || isNear ? 'text-danger' : 'text-muted'}`}
            >
              {(isOver || isNear) && <span aria-hidden="true">⚠ </span>}
              {budgetMessage}
            </p>
          </div>

          <div className="text-sm md:text-right">
            <p>
              <strong>{scheduledCount}</strong> scheduled activities
            </p>
            <p className="text-muted">
              {pendingCount === 0
                ? 'All changes synced'
                : `${pendingCount} change(s) waiting to sync`}
              {pendingCount > 0 && (
                <>
                  {' '}
                  <button type="button" onClick={onSyncNow} className="underline">
                    Sync now
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
