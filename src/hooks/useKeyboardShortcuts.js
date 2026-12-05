import { useEffect } from 'react';

// Global shortcuts: Ctrl/Cmd+Z = undo, Ctrl/Cmd+Y = redo, Ctrl/Cmd+N = new activity.
// They are ignored while the user types in a form field or while a dialog is open.
export function useKeyboardShortcuts({ onUndo, onRedo, onNew }) {
  useEffect(() => {
    function handleKeyDown(event) {
      const target = event.target;
      const isTyping =
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;
      if (isTyping) return;
      if (document.querySelector('[aria-modal="true"]')) return;

      const key = event.key.toLowerCase();
      const withCtrl = event.ctrlKey || event.metaKey;

      if (withCtrl && key === 'z' && !event.shiftKey) {
        event.preventDefault();
        onUndo();
      } else if (withCtrl && (key === 'y' || (key === 'z' && event.shiftKey))) {
        event.preventDefault();
        onRedo();
      } else if ((withCtrl || event.altKey) && key === 'n') {
        // Note: some browsers keep Ctrl+N for "new window", so Alt+N works too.
        event.preventDefault();
        onNew();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onUndo, onRedo, onNew]);
}
