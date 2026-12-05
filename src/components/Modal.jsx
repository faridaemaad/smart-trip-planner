import { useRef } from 'react';
import { useFocusTrap } from '../hooks/useFocusTrap.js';

// A shared dialog shell: dark overlay + centered box + focus trap + ESC to close.
export default function Modal({ titleId, onClose, wide = false, children }) {
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef, onClose);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`max-h-[90vh] w-full overflow-y-auto rounded-lg border border-line bg-card p-6 shadow-xl ${
          wide ? 'max-w-2xl' : 'max-w-md'
        }`}
      >
        {children}
      </div>
    </div>
  );
}
