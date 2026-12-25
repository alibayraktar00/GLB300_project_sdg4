/**
 * Kişisel telafi planı (`public.topic_progress`) için saf yardımcılar: ilerleme hesabı ve form girdisinin
 * okunması. Sayfa, Server Action ve veli paneli bunları kullanır.
 */

/** Bir öğrencinin bir üniteyle ilgili kaydı. */
export type TopicProgress = {
  topic_id: number;
  /** Ünite planda mı (öğrenci "kaçırdım" diye işaretledi mi)? */
  missed: boolean;
  /** "Bitirdim" zamanı; bitirilmediyse null. */
  completed_at: string | null;
};

export type PlanProgress = {
  /** Plandaki ünitelerden bitirilenlerin sayısı. */
  done: number;
  /** Plandaki ünite sayısı. */
  total: number;
  /** 0 ile 1 arası; plan boşsa 0. */
  fraction: number;
};

/** Plandaki (missed) ünitelerden kaçının bitirildiğini hesaplar. Plandan çıkarılan üniteler sayılmaz. */
export function planProgress(rows: readonly Pick<TopicProgress, 'missed' | 'completed_at'>[]): PlanProgress {
  const planned = rows.filter((row) => row.missed);
  const done = planned.filter((row) => row.completed_at !== null).length;
  const total = planned.length;
  return { done, total, fraction: total === 0 ? 0 : done / total };
}

/** smallint sınırı: topics.id bundan büyük olamaz. */
const MAX_TOPIC_ID = 32767;

/** Tek bir ünite kimliğini okur ("3" -> 3). Sayı değilse ya da aralık dışındaysa null. */
export function parseTopicId(value: FormDataEntryValue | null): number | null {
  if (typeof value !== 'string' || !/^[1-9][0-9]{0,4}$/.test(value)) return null;
  const id = Number(value);
  return id <= MAX_TOPIC_ID ? id : null;
}

/** İşaretlenen ünite kimliklerini okur: geçersiz değerler atlanır, tekrarlar bir kez sayılır. */
export function parseTopicIds(values: readonly FormDataEntryValue[]): number[] {
  const ids = new Set<number>();
  for (const value of values) {
    const id = parseTopicId(value);
    if (id !== null) ids.add(id);
  }
  return [...ids];
}
