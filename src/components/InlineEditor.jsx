import { useEffect, useRef, useState } from 'react';

// Shows text as a button. Click it (or press Enter) to edit.
// Enter or leaving the field saves. Escape cancels.
export default function InlineEditor({
  value,
  onSave,
  label,
  validate = () => '',
  type = 'text',
  display = null,
  className = '',
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const buttonRef = useRef(null);
  const returnFocus = useRef(false);
  const cancelled = useRef(false);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    } else if (returnFocus.current) {
      buttonRef.current?.focus();
      returnFocus.current = false;
    }
  }, [isEditing]);

  function startEditing() {
    setDraft(value);
    setError('');
    cancelled.current = false;
    setIsEditing(true);
  }

  function save(shouldReturnFocus) {
    if (cancelled.current) return;
    const message = validate(draft);
    if (message) {
      setError(message);
      return;
    }
    if (draft !== value) onSave(draft);
    returnFocus.current = shouldReturnFocus;
    setIsEditing(false);
  }

  function cancel() {
    cancelled.current = true;
    returnFocus.current = true;
    setIsEditing(false);
  }

  if (!isEditing) {
    return (
      <button
        ref={buttonRef}
        type="button"
        onClick={startEditing}
        title={`Click to edit ${label}`}
        className={`rounded px-1 text-left hover:bg-brand-soft ${className}`}
      >
        {display ?? value}
        {/* The visible text stays the button name; this extra hint is only for screen readers */}
        <span className="sr-only"> (edit {label})</span>
      </button>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save(true);
      }}
      className="inline-block"
    >
      <input
        ref={inputRef}
        type={type}
        step={type === 'number' ? 'any' : undefined}
        value={draft}
        aria-label={label}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${label}-error` : undefined}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => save(false)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            cancel();
          }
        }}
        className={`rounded border border-brand bg-card px-2 py-1 text-ink ${className}`}
      />
      {error && (
        <p id={`${label}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
