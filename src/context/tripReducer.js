import { createDefaultPresent } from '../utils/helpers.js';

const MAX_HISTORY = 50;

// The whole app state looks like this:
// {
//   past:    [older "present" states]   <- Undo goes back here
//   present: { trip, days, activities } <- what the user sees now
//   future:  [states we undid]          <- Redo goes forward here
//   queue:   [mutations waiting for the server (offline)]
// }
export function createInitialState() {
  return { past: [], present: createDefaultPresent(), future: [], queue: [] };
}

// Small helpers to change one item inside a list without mutating the old list.
function updateById(list, id, changes) {
  return list.map((item) => (item.id === id ? { ...item, ...changes } : item));
}

// "Data actions" change trip data. They are pure: same input -> same output.
export function applyAction(present, action) {
  const stamp = { lastModifiedAt: action.at };

  switch (action.type) {
    case 'RENAME_TRIP':
      return { ...present, trip: { ...present.trip, name: action.name } };

    case 'SET_BUDGET':
      return { ...present, trip: { ...present.trip, budget: action.budget } };

    case 'ADD_DAY':
      return { ...present, days: [...present.days, { ...action.day, ...stamp }] };

    case 'RENAME_DAY':
      return {
        ...present,
        days: present.days.map((day) =>
          day.id === action.id
            ? { ...day, title: action.title, version: day.version + 1, ...stamp }
            : day,
        ),
      };

    case 'ARCHIVE_DAY':
      return {
        ...present,
        days: present.days.map((day) =>
          day.id === action.id
            ? { ...day, archived: action.archived, version: day.version + 1, ...stamp }
            : day,
        ),
      };

    case 'ADD_ACTIVITY':
      return { ...present, activities: [...present.activities, { ...action.activity, ...stamp }] };

    case 'UPDATE_ACTIVITY':
      return {
        ...present,
        activities: present.activities.map((activity) =>
          activity.id === action.id
            ? { ...activity, ...action.changes, version: activity.version + 1, ...stamp }
            : activity,
        ),
      };

    case 'DELETE_ACTIVITY':
      return {
        ...present,
        activities: present.activities.filter((activity) => activity.id !== action.id),
      };

    case 'MOVE_ACTIVITY': {
      // Move the card to another day. If beforeId is set, put it just before that card.
      // If beforeId is null, put it at the end of the list.
      const moving = present.activities.find((activity) => activity.id === action.id);
      if (!moving || action.beforeId === action.id) return present;
      const moved = { ...moving, dayId: action.toDayId, version: moving.version + 1, ...stamp };
      const others = present.activities.filter((activity) => activity.id !== action.id);
      const index = action.beforeId
        ? others.findIndex((activity) => activity.id === action.beforeId)
        : -1;
      if (index === -1) return { ...present, activities: [...others, moved] };
      return { ...present, activities: [...others.slice(0, index), moved, ...others.slice(index)] };
    }

    // Used when the user resolves a conflict (server version or "my version" with a new version)
    case 'REPLACE_ACTIVITY':
      return {
        ...present,
        activities: updateById(present.activities, action.activity.id, action.activity),
      };

    case 'LOAD_SEED':
      return { ...present, days: action.days, activities: action.activities };

    default:
      return present;
  }
}

const DATA_ACTIONS = new Set([
  'RENAME_TRIP',
  'SET_BUDGET',
  'ADD_DAY',
  'RENAME_DAY',
  'ARCHIVE_DAY',
  'ADD_ACTIVITY',
  'UPDATE_ACTIVITY',
  'DELETE_ACTIVITY',
  'MOVE_ACTIVITY',
  'REPLACE_ACTIVITY',
  'LOAD_SEED',
]);

export function tripReducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      // Loaded from storage. History is not saved, so it starts empty.
      return { past: [], present: action.present, future: [], queue: action.queue };

    case 'UNDO': {
      if (state.past.length === 0) return state;
      return {
        ...state,
        past: state.past.slice(0, -1),
        present: state.past[state.past.length - 1],
        future: [state.present, ...state.future],
      };
    }

    case 'REDO': {
      if (state.future.length === 0) return state;
      return {
        ...state,
        past: [...state.past, state.present],
        present: state.future[0],
        future: state.future.slice(1),
      };
    }

    // The server said "500", so go back to the state before the optimistic change.
    case 'ROLLBACK': {
      const lastPast = state.past[state.past.length - 1];
      return {
        ...state,
        past: lastPast === action.snapshot ? state.past.slice(0, -1) : state.past,
        present: action.snapshot,
        future: [],
      };
    }

    case 'QUEUE_ADD':
      return { ...state, queue: [...state.queue, action.mutation] };

    case 'QUEUE_REMOVE':
      return { ...state, queue: state.queue.filter((item) => item.id !== action.id) };

    default: {
      if (!DATA_ACTIONS.has(action.type)) return state;
      const next = applyAction(state.present, action);
      if (next === state.present) return state;
      return {
        ...state,
        // Save the old state in history (keep only the last 50)
        past: [...state.past, state.present].slice(-MAX_HISTORY),
        present: next,
        future: [], // a new change clears the redo history
      };
    }
  }
}
