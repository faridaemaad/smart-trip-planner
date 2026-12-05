import { v4 as uuid } from 'uuid';

// ---------- Constants ----------
export const TAGS = ['Transit', 'Food', 'Sightseeing', 'Hotel', 'Culture', 'Shopping'];
export const CURRENCIES = ['L.E.', 'USD', 'EUR'];
export const OVERPACKED_MINUTES = 12 * 60; // 720 minutes
export const VIRTUALIZE_AFTER = 30; // columns with more cards than this are "windowed"

// All money is stored in L.E. and converted only when we DISPLAY it.
// (Fixed demo rates, a real app would fetch them.)
const RATES = { 'L.E.': 1, USD: 0.02, EUR: 0.018 };

// ---------- Money & time ----------
export function convertFromLE(amountLE, currency) {
  return amountLE * RATES[currency];
}

export function convertToLE(amount, currency) {
  return amount / RATES[currency];
}

export function formatMoney(amountLE, currency) {
  const value = convertFromLE(amountLE, currency);
  if (currency === 'L.E.') {
    return `${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} L.E.`;
  }
  return value.toLocaleString('en-US', { style: 'currency', currency });
}

export function formatDuration(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

// ---------- Rollups ----------
export function getDayTotals(activities) {
  let minutes = 0;
  let cost = 0;
  for (const activity of activities) {
    minutes += activity.duration;
    cost += activity.cost;
  }
  return { minutes, cost };
}

// Trip totals only count activities that are on a real (not archived, not "ideas") day.
export function getTripTotals(days, activities) {
  const scheduledDayIds = new Set(
    days.filter((day) => !day.archived && !day.isUnscheduled).map((day) => day.id),
  );
  const scheduled = activities.filter((activity) => scheduledDayIds.has(activity.dayId));
  const { cost } = getDayTotals(scheduled);
  return { spend: cost, scheduledCount: scheduled.length };
}

// ---------- Filtering ----------
// Match the search text (title, notes, tags) AND at least one selected tag (if any).
export function filterActivities(activities, query, tags) {
  const text = query.trim().toLowerCase();
  return activities.filter((activity) => {
    const matchesTag = tags.length === 0 || activity.tags.some((tag) => tags.includes(tag));
    if (!matchesTag) return false;
    if (!text) return true;
    const haystack = `${activity.title} ${activity.notes} ${activity.tags.join(' ')}`.toLowerCase();
    return haystack.includes(text);
  });
}

// { dayId: [activity, activity, ...] } (keeps the original order)
export function groupByDay(activities) {
  const groups = {};
  for (const activity of activities) {
    if (!groups[activity.dayId]) groups[activity.dayId] = [];
    groups[activity.dayId].push(activity);
  }
  return groups;
}

// True when both lists contain exactly the same objects (used by React.memo comparisons).
export function sameList(a, b) {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  return a.every((item, index) => item === b[index]);
}

// ---------- Factories (new items get a stable UUID v4) ----------
export function createDay(title, isUnscheduled = false) {
  return {
    id: uuid(),
    title,
    archived: false,
    isUnscheduled,
    version: 1,
    lastModifiedAt: new Date().toISOString(),
  };
}

export function createActivity(dayId, fields = {}) {
  return {
    id: uuid(),
    dayId,
    title: '',
    notes: '',
    duration: 60,
    cost: 0,
    tags: [],
    version: 1,
    lastModifiedAt: new Date().toISOString(),
    ...fields,
  };
}

export function createDefaultPresent() {
  const ideas = createDay('Unscheduled Ideas', true);
  const day1 = createDay('Day 1: Arrival');
  const day2 = createDay('Day 2: Old Cairo');
  return {
    trip: { name: 'Cairo & Luxor Getaway', budget: 20000 },
    days: [ideas, day1, day2],
    activities: [
      createActivity(ideas.id, {
        title: 'Felucca ride at sunset',
        notes: 'Ask the hotel for a good captain.',
        duration: 90,
        cost: 300,
        tags: ['Sightseeing'],
      }),
      createActivity(day1.id, {
        title: 'Airport pickup',
        notes: 'Driver will hold a sign.',
        duration: 60,
        cost: 450,
        tags: ['Transit'],
      }),
      createActivity(day1.id, {
        title: 'Check in at the hotel',
        duration: 30,
        cost: 3500,
        tags: ['Hotel'],
      }),
      createActivity(day2.id, {
        title: 'Egyptian Museum visit',
        notes: 'Book tickets online to skip the line.',
        duration: 180,
        cost: 600,
        tags: ['Culture', 'Sightseeing'],
      }),
      createActivity(day2.id, {
        title: 'Koshari lunch',
        duration: 60,
        cost: 120,
        tags: ['Food'],
      }),
    ],
  };
}

// ---------- Sync helper ----------
// Turns a reducer action into a "mutation" we can send to the (mock) server.
// Returns null for actions that are never synced (undo, seed data, ...).
export function describeMutation(action, before, after) {
  const mutation = { id: uuid(), op: action.type, at: action.at };
  switch (action.type) {
    case 'ADD_DAY':
    case 'RENAME_DAY':
    case 'ARCHIVE_DAY': {
      const id = action.type === 'ADD_DAY' ? action.day.id : action.id;
      return {
        ...mutation,
        entityType: 'day',
        entityId: id,
        before: before.days.find((day) => day.id === id) ?? null,
        local: after.days.find((day) => day.id === id) ?? null,
      };
    }
    case 'ADD_ACTIVITY':
    case 'UPDATE_ACTIVITY':
    case 'MOVE_ACTIVITY':
    case 'DELETE_ACTIVITY': {
      const id = action.type === 'ADD_ACTIVITY' ? action.activity.id : action.id;
      return {
        ...mutation,
        entityType: 'activity',
        entityId: id,
        before: before.activities.find((activity) => activity.id === id) ?? null,
        local: after.activities.find((activity) => activity.id === id) ?? null,
      };
    }
    case 'RENAME_TRIP':
    case 'SET_BUDGET':
      return {
        ...mutation,
        entityType: 'trip',
        entityId: 'trip',
        before: before.trip,
        local: after.trip,
      };
    default:
      return null;
  }
}
