import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { createInitialState, tripReducer } from './tripReducer.js';
import { describeMutation, createDay, createActivity } from '../utils/helpers.js';
import { createSeedData } from '../utils/seed.js';
import { isOnline, sendMutation } from '../services/api.js';
import { clearAll, loadTrip, saveTrip } from '../services/storage.js';

const TripContext = createContext(null);

const SYNC_INTERVAL_MS = 30_000; // flush the offline queue every 30 seconds

// "notify(message, type)" is passed in by App.jsx and shows a Toast.
export function TripProvider({ children, notify }) {
  const [state, dispatch] = useReducer(tripReducer, undefined, createInitialState);
  const [isLoading, setIsLoading] = useState(true);
  const [conflict, setConflict] = useState(null); // { mutation, local, server, fromQueue }

  // Refs let our callbacks always read the newest values without being re-created.
  const stateRef = useRef(state);
  const conflictOpenRef = useRef(false);
  const isFlushingRef = useRef(false);

  // Every change goes through here: update our ref + tell the reducer.
  const send = useCallback((action) => {
    const stamped = { ...action, at: new Date().toISOString() };
    stateRef.current = tripReducer(stateRef.current, stamped);
    dispatch(stamped);
    return stamped;
  }, []);

  const showConflict = useCallback((data) => {
    conflictOpenRef.current = true;
    setConflict(data);
  }, []);

  const closeConflict = useCallback(() => {
    conflictOpenRef.current = false;
    setConflict(null);
  }, []);

  // ---------- Optimistic update ----------
  // 1) change the UI right away  2) ask the server  3) undo the change if the server says 500
  const mutate = useCallback(
    async (action) => {
      const snapshot = stateRef.current.present;
      const stamped = send(action);
      const mutation = describeMutation(stamped, snapshot, stateRef.current.present);
      if (!mutation) return; // not a synced action

      if (!isOnline()) {
        send({ type: 'QUEUE_ADD', mutation });
        notify('You are offline. Saved on this device and will sync later.', 'info');
        return;
      }

      const result = await sendMutation(mutation);
      if (result.status === 'ok') return;

      if (result.status === 'offline') {
        send({ type: 'QUEUE_ADD', mutation });
        notify('No connection. Saved on this device and will sync later.', 'info');
      } else if (result.status === 'conflict') {
        showConflict({
          mutation,
          local: mutation.local,
          server: result.serverVersion,
          fromQueue: false,
        });
      } else {
        send({ type: 'ROLLBACK', snapshot }); // revert, including the rolled-up totals
        notify('The server could not save your change, so it was undone.', 'error');
      }
    },
    [notify, send, showConflict],
  );

  // ---------- Background sync ----------
  const flushQueue = useCallback(async () => {
    if (isFlushingRef.current || conflictOpenRef.current || !isOnline()) return;
    isFlushingRef.current = true;
    try {
      for (const mutation of [...stateRef.current.queue]) {
        const result = await sendMutation(mutation);
        if (result.status === 'ok') {
          send({ type: 'QUEUE_REMOVE', id: mutation.id });
        } else if (result.status === 'conflict') {
          showConflict({
            mutation,
            local: mutation.local,
            server: result.serverVersion,
            fromQueue: true,
          });
          break;
        } else {
          if (result.status === 'error') notify('Sync failed. Will try again soon.', 'error');
          break; // offline or server error: keep the rest in the queue
        }
      }
    } finally {
      isFlushingRef.current = false;
    }
  }, [notify, send, showConflict]);

  // ---------- Conflict resolution ----------
  const resolveKeepMine = useCallback(async () => {
    const { mutation, server, fromQueue } = conflict;
    closeConflict();
    if (fromQueue) send({ type: 'QUEUE_REMOVE', id: mutation.id });

    // Last-Write-Wins: our copy gets a version newer than the server's.
    send({
      type: 'REPLACE_ACTIVITY',
      activity: { ...mutation.local, version: server.version + 1 },
    });
    const forced = { ...mutation, force: true };
    const result = await sendMutation(forced);
    if (result.status === 'ok') {
      notify('Your version was saved.', 'success');
    } else {
      send({ type: 'QUEUE_ADD', mutation: forced });
      notify('Could not reach the server. Your version will sync later.', 'info');
    }
  }, [conflict, closeConflict, notify, send]);

  const resolveUseServer = useCallback(() => {
    const { mutation, server, fromQueue } = conflict;
    closeConflict();
    if (fromQueue) send({ type: 'QUEUE_REMOVE', id: mutation.id });
    send({ type: 'REPLACE_ACTIVITY', activity: server });
    notify('Server version applied.', 'success');
  }, [conflict, closeConflict, notify, send]);

  // The user closed the dialog (ESC / "Decide later"). Keep the change in the queue so it comes back.
  const dismissConflict = useCallback(() => {
    if (conflict && !conflict.fromQueue) send({ type: 'QUEUE_ADD', mutation: conflict.mutation });
    closeConflict();
    notify('Conflict saved for later. It will show again on the next sync.', 'info');
  }, [conflict, closeConflict, notify, send]);

  // ---------- Effects ----------
  // 1) Load saved data once
  useEffect(() => {
    const saved = loadTrip();
    if (saved?.present) {
      send({ type: 'HYDRATE', present: saved.present, queue: saved.queue ?? [] });
    }
    const timer = setTimeout(() => setIsLoading(false), 600); // short delay so the skeleton is visible
    return () => clearTimeout(timer);
  }, [send]);

  // 2) Save to storage whenever the data or queue changes (not the undo history)
  useEffect(() => {
    if (isLoading) return;
    saveTrip({ present: state.present, queue: state.queue });
  }, [state.present, state.queue, isLoading]);

  // 3) Sync when the browser comes back online + every 30 seconds
  useEffect(() => {
    if (isLoading) return undefined;
    flushQueue();
    window.addEventListener('online', flushQueue);
    const timer = setInterval(flushQueue, SYNC_INTERVAL_MS);
    return () => {
      window.removeEventListener('online', flushQueue);
      clearInterval(timer);
    };
  }, [isLoading, flushQueue]);

  // ---------- Public actions (stable functions) ----------
  const actions = useMemo(
    () => ({
      renameTrip: (name) => mutate({ type: 'RENAME_TRIP', name }),
      setBudget: (budget) => mutate({ type: 'SET_BUDGET', budget }),
      addDay: (title) => mutate({ type: 'ADD_DAY', day: createDay(title) }),
      renameDay: (id, title) => mutate({ type: 'RENAME_DAY', id, title }),
      archiveDay: (id, archived) => mutate({ type: 'ARCHIVE_DAY', id, archived }),
      addActivity: (dayId, fields) =>
        mutate({ type: 'ADD_ACTIVITY', activity: createActivity(dayId, fields) }),
      updateActivity: (id, changes) => mutate({ type: 'UPDATE_ACTIVITY', id, changes }),
      deleteActivity: (id) => mutate({ type: 'DELETE_ACTIVITY', id }),
      moveActivity: (id, toDayId, beforeId = null) =>
        mutate({ type: 'MOVE_ACTIVITY', id, toDayId, beforeId }),
      undo: () => send({ type: 'UNDO' }),
      redo: () => send({ type: 'REDO' }),
      loadSeedData: () => send({ type: 'LOAD_SEED', ...createSeedData() }),
      resetAll: () => {
        clearAll();
        window.location.reload();
      },
    }),
    [mutate, send],
  );

  const value = useMemo(
    () => ({
      trip: state.present.trip,
      days: state.present.days,
      activities: state.present.activities,
      pendingCount: state.queue.length,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
      isLoading,
      conflict,
      resolveKeepMine,
      resolveUseServer,
      dismissConflict,
      flushQueue,
      actions,
    }),
    [
      state,
      isLoading,
      conflict,
      resolveKeepMine,
      resolveUseServer,
      dismissConflict,
      flushQueue,
      actions,
    ],
  );

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip() {
  const context = useContext(TripContext);
  if (!context) throw new Error('useTrip must be used inside <TripProvider>');
  return context;
}
