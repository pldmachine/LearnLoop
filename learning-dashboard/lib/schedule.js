// Powtórki rozłożone w czasie (spaced repetition).
// Odstęp po N-tej powtórce = intervals[N-1] dni od ostatniej powtórki; po wyczerpaniu listy – ostatni odstęp.
export const DEFAULT_INTERVALS = [1, 3, 7, 14, 30, 90];

const DAY = 86400000;
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

/** { state: 'new'|'overdue'|'today'|'later', due: Date|null, daysUntil: number|null, interval } */
export function schedule(dates, intervals = DEFAULT_INTERVALS) {
  if (!dates?.length) return { state: 'new', due: null, daysUntil: null, interval: null };
  const list = intervals?.length ? intervals : DEFAULT_INTERVALS;
  const interval = list[Math.min(dates.length - 1, list.length - 1)];
  const due = new Date(startOfDay(dates[dates.length - 1]).getTime() + interval * DAY);
  const daysUntil = Math.round((due - startOfDay(new Date())) / DAY);
  const state = daysUntil < 0 ? 'overdue' : daysUntil === 0 ? 'today' : 'later';
  return { state, due, daysUntil, interval };
}

export function scheduleLabel(s) {
  if (s.state === 'new') return 'nowy';
  if (s.state === 'today') return 'dziś';
  if (s.state === 'overdue') return `zaległe ${-s.daysUntil} ${-s.daysUntil === 1 ? 'dzień' : 'dni'}`;
  return `za ${s.daysUntil} ${s.daysUntil === 1 ? 'dzień' : 'dni'}`;
}
