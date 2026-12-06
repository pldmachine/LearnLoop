import { getActiveTopic, getIterations, totals } from '@/lib/db';
import { findTopic } from '@/lib/scan';

/** Opis aktywnego tematu (do strony i do Pomodoro) albo null. */
export function describeActive() {
  const key = getActiveTopic();
  if (!key) return null;
  const topic = findTopic(key);
  const t = totals(getIterations(key));
  return topic ? { ...topic, ...t } : { key, title: key, missing: true, ...t };
}
