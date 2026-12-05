import Modal from './Modal.jsx';
import { formatDuration, formatMoney } from '../utils/helpers.js';

// Shown when the server answers HTTP 409: "someone changed this activity before you".
// The user picks which version to keep.
export default function ConflictModal({
  conflict,
  days,
  currency,
  onKeepMine,
  onUseServer,
  onClose,
}) {
  const { local, server } = conflict;
  const dayName = (id) => days.find((day) => day.id === id)?.title ?? 'Unknown day';

  const rows = [
    ['Title', local.title, server.title],
    ['Cost', formatMoney(local.cost, currency), formatMoney(server.cost, currency)],
    ['Duration', formatDuration(local.duration), formatDuration(server.duration)],
    ['Day', dayName(local.dayId), dayName(server.dayId)],
    ['Notes', local.notes || '(none)', server.notes || '(none)'],
    ['Tags', local.tags.join(', ') || '(none)', server.tags.join(', ') || '(none)'],
  ];

  return (
    <Modal titleId="conflict-title" onClose={onClose} wide>
      <h2 id="conflict-title" className="font-display text-2xl font-semibold">
        Version conflict
      </h2>
      <p className="mt-2 text-muted">
        This activity was changed on the server after you started editing. Choose which version to
        keep. Rows marked “Different” do not match.
      </p>

      <table className="mt-4 w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="py-2 pr-3">
              Field
            </th>
            <th scope="col" className="py-2 pr-3">
              My version
            </th>
            <th scope="col" className="py-2">
              Server version
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([field, mine, theirs]) => {
            const isDifferent = mine !== theirs;
            return (
              <tr key={field} className={isDifferent ? 'bg-warn-soft' : ''}>
                <th scope="row" className="py-2 pr-3 font-medium">
                  {field}
                  {isDifferent && (
                    <span className="block text-xs font-semibold text-warn">Different</span>
                  )}
                </th>
                <td className="py-2 pr-3">{mine}</td>
                <td className="py-2">{theirs}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-line px-4 py-2 font-medium hover:bg-brand-soft"
        >
          Decide later
        </button>
        <button
          type="button"
          onClick={onUseServer}
          className="rounded-md border border-brand px-4 py-2 font-medium text-brand hover:bg-brand-soft"
        >
          Use Server Version
        </button>
        <button
          type="button"
          data-autofocus
          onClick={onKeepMine}
          className="rounded-md bg-brand px-4 py-2 font-medium text-on-brand"
        >
          Keep My Version
        </button>
      </div>
    </Modal>
  );
}
