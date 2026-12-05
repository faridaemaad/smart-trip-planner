import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { v4 as uuid } from 'uuid';
import Header from './components/Header.jsx';
import Toolbar from './components/Toolbar.jsx';
import ItineraryBoard from './components/ItineraryBoard.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import ToastContainer from './components/Toast.jsx';
import DevPanel from './components/DevPanel.jsx';
import { TripProvider, useTrip } from './context/TripProvider.jsx';
import { useUrlFilters } from './hooks/useUrlFilters.js';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts.js';
import { loadPrefs, savePrefs } from './services/storage.js';
import { OVERPACKED_MINUTES, getDayTotals, getTripTotals, groupByDay } from './utils/helpers.js';

// Code splitting: these two modals are downloaded only when they are first needed.
const ActivityDetailModal = lazy(() => import('./components/ActivityDetailModal.jsx'));
const ConflictModal = lazy(() => import('./components/ConflictModal.jsx'));

function LoadingModalFallback() {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60">
      <p role="status" className="rounded-lg bg-card px-6 py-4 font-medium">
        Loading the editor...
      </p>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div aria-busy="true" className="mx-auto max-w-[1600px] animate-pulse px-4 py-6">
      <p role="status" className="sr-only">
        Loading your trip...
      </p>
      <div className="h-10 w-72 rounded bg-line" />
      <div className="mt-4 h-4 w-full rounded bg-line" />
      <div className="mt-8 flex gap-4">
        {[1, 2, 3].map((n) => (
          <div key={n} className="w-80 shrink-0 space-y-3 rounded-lg border-2 border-line p-3">
            <div className="h-6 w-40 rounded bg-line" />
            <div className="h-24 rounded bg-line" />
            <div className="h-24 rounded bg-line" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Workspace() {
  const {
    trip,
    days,
    activities,
    isLoading,
    pendingCount,
    canUndo,
    canRedo,
    conflict,
    actions,
    resolveKeepMine,
    resolveUseServer,
    dismissConflict,
    flushQueue,
  } = useTrip();
  const { filters, setQuery, toggleTag, clearFilters } = useUrlFilters();

  // ---------- Local UI state (useState) ----------
  const [theme, setTheme] = useState(
    () =>
      loadPrefs()?.theme ??
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  );
  const [currency, setCurrency] = useState(() => loadPrefs()?.currency ?? 'L.E.');
  const [activityModal, setActivityModal] = useState(null); // { activityId, dayId, startInEditMode }
  const [confirm, setConfirm] = useState(null); // { title, message, confirmLabel, onConfirm }
  const [announcement, setAnnouncement] = useState('');

  // Always-fresh copy of the data, so our callbacks can stay stable (no re-creation).
  const dataRef = useRef({ days, activities });
  useEffect(() => {
    dataRef.current = { days, activities };
  });

  const announce = useCallback((message) => setAnnouncement(message), []);

  // ---------- Side effects (useEffect) ----------
  // Apply the theme: add/remove the "dark" class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    return () => document.documentElement.classList.remove('dark');
  }, [theme]);

  // Remember theme + currency
  useEffect(() => {
    savePrefs({ theme, currency });
  }, [theme, currency]);

  // ---------- Derived values (useMemo) ----------
  const tripTotals = useMemo(() => getTripTotals(days, activities), [days, activities]);

  const overpackedNames = useMemo(() => {
    const byDay = groupByDay(activities);
    return days
      .filter((day) => !day.archived && !day.isUnscheduled)
      .filter((day) => getDayTotals(byDay[day.id] ?? []).minutes > OVERPACKED_MINUTES)
      .map((day) => day.title)
      .join(', ');
  }, [days, activities]);

  useEffect(() => {
    if (overpackedNames) announce(`Warning: overpacked day. ${overpackedNames}.`);
  }, [overpackedNames, announce]);

  const isOverBudget = tripTotals.spend > trip.budget;
  useEffect(() => {
    if (isOverBudget) announce('Warning: your trip is over budget.');
  }, [isOverBudget, announce]);

  // ---------- Stable callbacks (useCallback) ----------
  const handleOpen = useCallback(
    (id) => setActivityModal({ activityId: id, startInEditMode: false }),
    [],
  );
  const handleEdit = useCallback(
    (id) => setActivityModal({ activityId: id, startInEditMode: true }),
    [],
  );
  const handleAddActivity = useCallback(
    (dayId) => setActivityModal({ activityId: null, dayId, startInEditMode: true }),
    [],
  );

  const handleQuickAdd = useCallback(() => {
    const firstDay = dataRef.current.days.find((day) => !day.archived);
    if (firstDay) handleAddActivity(firstDay.id);
  }, [handleAddActivity]);

  const handleDelete = useCallback(
    (id) => {
      const activity = dataRef.current.activities.find((item) => item.id === id);
      if (!activity) return;
      setActivityModal(null);
      setConfirm({
        title: 'Delete this activity?',
        message: `“${activity.title}” will be removed from your trip. You can bring it back with Undo.`,
        confirmLabel: 'Delete',
        onConfirm: () => {
          actions.deleteActivity(id);
          announce(`Deleted ${activity.title}.`);
          setConfirm(null);
        },
      });
    },
    [actions, announce],
  );

  const handleMove = useCallback(
    (id, toDayId, beforeId) => {
      const { days: allDays, activities: allActivities } = dataRef.current;
      const activity = allActivities.find((item) => item.id === id);
      if (!activity || id === beforeId) return;
      actions.moveActivity(id, toDayId, beforeId);
      const dayTitle = allDays.find((day) => day.id === toDayId)?.title ?? 'another day';
      announce(
        activity.dayId === toDayId
          ? `Reordered ${activity.title} in ${dayTitle}.`
          : `Moved ${activity.title} to ${dayTitle}.`,
      );
    },
    [actions, announce],
  );

  const handleArchiveDay = useCallback(
    (id) => {
      const day = dataRef.current.days.find((item) => item.id === id);
      if (!day) return;
      setConfirm({
        title: 'Archive this day?',
        message: `“${day.title}” will be hidden from the board. Its activities are kept and no longer count in the trip totals. You can restore it later.`,
        confirmLabel: 'Archive',
        onConfirm: () => {
          actions.archiveDay(id, true);
          announce(`Archived ${day.title}.`);
          setConfirm(null);
        },
      });
    },
    [actions, announce],
  );

  const handleRestoreDay = useCallback((id) => actions.archiveDay(id, false), [actions]);

  const handleAddDay = useCallback(() => {
    const realDays = dataRef.current.days.filter((day) => !day.isUnscheduled).length;
    actions.addDay(`Day ${realDays + 1}`);
    announce('New day added.');
  }, [actions, announce]);

  const handleUndo = useCallback(() => {
    actions.undo();
    announce('Undid the last change.');
  }, [actions, announce]);

  const handleRedo = useCallback(() => {
    actions.redo();
    announce('Redid the change.');
  }, [actions, announce]);

  const handleSeed = useCallback(() => {
    setConfirm({
      title: 'Replace your trip with sample data?',
      message: 'This loads 500+ sample activities and replaces the current days and activities.',
      confirmLabel: 'Load sample data',
      onConfirm: () => {
        actions.loadSeedData();
        setConfirm(null);
      },
    });
  }, [actions]);

  const handleReset = useCallback(() => {
    setConfirm({
      title: 'Reset all saved data?',
      message: 'This deletes everything stored on this device and reloads the app.',
      confirmLabel: 'Reset',
      onConfirm: actions.resetAll,
    });
  }, [actions]);

  const handleSaveActivity = useCallback(
    (fields) => {
      const { activityId } = activityModal;
      if (activityId) {
        const original = dataRef.current.activities.find((item) => item.id === activityId);
        const hasChanges = Object.keys(fields).some(
          (key) => JSON.stringify(fields[key]) !== JSON.stringify(original[key]),
        );
        if (hasChanges) actions.updateActivity(activityId, fields);
      } else {
        actions.addActivity(fields.dayId, fields);
      }
      announce('Activity saved.');
      setActivityModal(null);
    },
    [activityModal, actions, announce],
  );

  const closeActivityModal = useCallback(() => setActivityModal(null), []);
  const closeConfirm = useCallback(() => setConfirm(null), []);

  useKeyboardShortcuts({ onUndo: handleUndo, onRedo: handleRedo, onNew: handleQuickAdd });

  if (isLoading) return <LoadingSkeleton />;

  const modalActivity = activityModal?.activityId
    ? activities.find((item) => item.id === activityModal.activityId)
    : null;
  const showActivityModal = activityModal && (!activityModal.activityId || modalActivity);
  const activeDays = days.filter((day) => !day.archived);

  return (
    <div className="min-h-screen">
      <a
        href="#board"
        className="sr-only rounded bg-brand px-3 py-2 text-on-brand focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50"
      >
        Skip to itinerary
      </a>

      <Header
        tripName={trip.name}
        budget={trip.budget}
        spend={tripTotals.spend}
        scheduledCount={tripTotals.scheduledCount}
        currency={currency}
        theme={theme}
        pendingCount={pendingCount}
        canUndo={canUndo}
        canRedo={canRedo}
        onRenameTrip={actions.renameTrip}
        onSetBudget={actions.setBudget}
        onCurrencyChange={setCurrency}
        onToggleTheme={() => setTheme((old) => (old === 'dark' ? 'light' : 'dark'))}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSyncNow={flushQueue}
      />

      <Toolbar
        filters={filters}
        onQueryChange={setQuery}
        onToggleTag={toggleTag}
        onClear={clearFilters}
        onAddActivity={handleQuickAdd}
        onAddDay={handleAddDay}
      />

      <main id="board" className="mx-auto max-w-[1600px] px-4">
        <ItineraryBoard
          days={days}
          activities={activities}
          filters={filters}
          currency={currency}
          announce={announce}
          onAddActivity={handleAddActivity}
          onRenameDay={actions.renameDay}
          onArchiveDay={handleArchiveDay}
          onRestoreDay={handleRestoreDay}
          onOpen={handleOpen}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onMove={handleMove}
        />
      </main>

      <DevPanel onSeed={handleSeed} onReset={handleReset} />

      {/* Screen readers read this text out loud when it changes */}
      <p role="status" className="sr-only">
        {announcement}
      </p>

      <Suspense fallback={<LoadingModalFallback />}>
        {showActivityModal && (
          <ActivityDetailModal
            activity={modalActivity}
            startInEditMode={activityModal.startInEditMode}
            defaultDayId={activityModal.dayId ?? activeDays[0]?.id}
            days={activeDays}
            currency={currency}
            onSave={handleSaveActivity}
            onDelete={handleDelete}
            onClose={closeActivityModal}
          />
        )}
        {conflict && (
          <ConflictModal
            conflict={conflict}
            days={days}
            currency={currency}
            onKeepMine={resolveKeepMine}
            onUseServer={resolveUseServer}
            onClose={dismissConflict}
          />
        )}
      </Suspense>

      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          onConfirm={confirm.onConfirm}
          onCancel={closeConfirm}
        />
      )}
    </div>
  );
}

export default function App() {
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'info') => {
    setToasts((old) => [...old, { id: uuid(), message, type }]);
  }, []);
  const dismissToast = useCallback((id) => {
    setToasts((old) => old.filter((toast) => toast.id !== id));
  }, []);

  return (
    <ErrorBoundary>
      <TripProvider notify={notify}>
        <Workspace />
      </TripProvider>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </ErrorBoundary>
  );
}
