import { createActivity, createDay, TAGS } from './helpers.js';

// Realistic ideas used to build 500+ activities for the performance test.
const PLACES = [
  'Khan el-Khalili',
  'Giza Pyramids',
  'Karnak Temple',
  'Luxor Temple',
  'Valley of the Kings',
  'Citadel of Saladin',
  'Coptic Cairo',
  'Al-Azhar Park',
  'Nile corniche',
  'Grand Egyptian Museum',
  'Philae Temple',
  'Abu Simbel',
  'Aswan High Dam',
  'Hanging Church',
  'Islamic Cairo',
];
const KINDS = [
  { word: 'Visit', tag: 'Sightseeing', cost: [0, 400], minutes: [60, 180] },
  { word: 'Guided tour of', tag: 'Culture', cost: [200, 900], minutes: [90, 240] },
  { word: 'Lunch near', tag: 'Food', cost: [80, 400], minutes: [45, 90] },
  { word: 'Taxi to', tag: 'Transit', cost: [50, 300], minutes: [15, 60] },
  { word: 'Shopping at', tag: 'Shopping', cost: [100, 1500], minutes: [30, 120] },
  { word: 'Rest at hotel by', tag: 'Hotel', cost: [0, 100], minutes: [30, 90] },
];

// Pick a number in [min, max], rounded to steps of "step".
function randomBetween([min, max], step) {
  const value = min + Math.random() * (max - min);
  return Math.round(value / step) * step;
}

export function createSeedData(total = 520, dayCount = 6) {
  const ideas = createDay('Unscheduled Ideas', true);
  const days = [ideas];
  for (let i = 1; i <= dayCount; i++) {
    days.push(createDay(`Day ${i}`));
  }

  const activities = [];
  for (let i = 0; i < total; i++) {
    const kind = KINDS[i % KINDS.length];
    const place = PLACES[Math.floor(Math.random() * PLACES.length)];
    const extraTag = TAGS[Math.floor(Math.random() * TAGS.length)];
    activities.push(
      createActivity(days[i % days.length].id, {
        title: `${kind.word} ${place}`,
        notes: `Idea #${i + 1}. Check opening hours before going.`,
        duration: randomBetween(kind.minutes, 15),
        cost: randomBetween(kind.cost, 10),
        tags: kind.tag === extraTag ? [kind.tag] : [kind.tag, extraTag],
      }),
    );
  }
  return { days, activities };
}
