import type { TopicProgress } from './catch-up-plan';

/**
 * Günlük hedefin ünitesi. "unit": plandaki ilk bitmemiş ünite; "no-plan": öğrenci henüz ünite seçmedi;
 * "finished": plandaki bütün üniteler bitti.
 */
export type DailyGoal<T> = { kind: 'unit'; topic: T } | { kind: 'no-plan' } | { kind: 'finished' };

/**
 * Bugünün ünitesini seçer. `topics` müfredat sırasıyla gelir (`listTopics`); plan sayfasıyla aynı sıra kullanılır.
 * Listede olmayan üniteler (silinmiş olsa bile) sayılmaz.
 */
export function pickDailyGoal<T extends { id: number }>(
  topics: readonly T[],
  progress: readonly TopicProgress[],
): DailyGoal<T> {
  const planned = new Map(progress.filter((row) => row.missed).map((row) => [row.topic_id, row.completed_at !== null]));
  const units = topics.filter((topic) => planned.has(topic.id));
  if (units.length === 0) return { kind: 'no-plan' };
  const topic = units.find((unit) => planned.get(unit.id) === false);
  return topic ? { kind: 'unit', topic } : { kind: 'finished' };
}
