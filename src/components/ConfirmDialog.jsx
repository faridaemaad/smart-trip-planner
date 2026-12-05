import Modal from './Modal.jsx';

// Asks "Are you sure?" before a destructive action (delete, archive, replace data).
export default function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }) {
  return (
    <Modal titleId="confirm-title" onClose={onCancel}>
      <h2 id="confirm-title" className="font-display text-xl font-semibold">
        {title}
      </h2>
      <p className="mt-2 text-muted">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          data-autofocus
          onClick={onCancel}
          className="rounded-md border border-line px-4 py-2 font-medium hover:bg-brand-soft"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="rounded-md bg-danger px-4 py-2 font-medium text-card hover:opacity-90"
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
