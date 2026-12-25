import type { ReactNode } from 'react';

import { ButtonLink } from '@/components/Button';
import { formatSessionTime } from '@/lib/format';
import type { Session } from '@/lib/session';
import { tr } from '@/strings/tr';

import styles from './sessions.module.css';

type SessionListProps = {
  sessions: Session[];
  /** Başlık düzeyi: sayfada bölüm başlığı h2 ise 3. */
  headingLevel?: 2 | 3;
  /** Verilirse öğrencinin rumuzu gösterilir (veli birden çok çocukta, gönüllü her zaman). */
  studentName?: (studentId: string) => string | undefined;
  /** "Derse katıl" (öğrenci, veli) ya da "Ders bağlantısını aç" (gönüllü); null ise bağlantı gösterilmez. */
  linkLabel?: string | null;
  /** Durum metni gösterilsin mi (gönüllünün geçmiş dersleri). */
  showStatus?: boolean;
  /** Her dersin altına eklenecek içerik (gönüllünün "Yapıldı / Yapılmadı" düğmeleri). */
  renderActions?: (session: Session) => ReactNode;
};

/**
 * Ders listesi: zaman (Türkiye saati, gün adıyla), süre, isteğe bağlı öğrenci ve durum, dış bağlantı. Bağlantı yeni
 * sekmede açılır; ekran okuyucu ders zamanını ve yeni sekmeyi de duyar.
 */
export function SessionList({
  sessions,
  headingLevel = 3,
  studentName,
  linkLabel = tr.sessionCard.join,
  showStatus = false,
  renderActions,
}: SessionListProps) {
  const Heading = `h${headingLevel}` as const;
  const card = tr.sessionCard;
  return (
    <ul className={styles.list}>
      {sessions.map((session) => {
        const when = formatSessionTime(session.starts_at);
        const name = studentName?.(session.student_id);
        return (
          <li key={session.id} className={styles.item}>
            <Heading className={styles.when}>{when}</Heading>
            <p className={styles.meta}>
              <span>{card.duration(session.duration_minutes)}</span>
              {name ? <span>{card.student(name)}</span> : null}
              {showStatus ? <span className={styles[session.status]}>{card.status[session.status]}</span> : null}
            </p>
            {linkLabel ? (
              <div>
                <ButtonLink
                  href={session.meeting_url}
                  external
                  target="_blank"
                  variant="secondary"
                  icon="open_in_new"
                >
                  {linkLabel}
                  <span className="sr-only">{` ${card.linkContext(when)}`}</span>
                </ButtonLink>
              </div>
            ) : null}
            {renderActions?.(session)}
          </li>
        );
      })}
    </ul>
  );
}
