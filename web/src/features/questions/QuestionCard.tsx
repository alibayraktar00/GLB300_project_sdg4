import type { ReactNode } from 'react';

import { formatDateTime } from '@/lib/format';
import type { Answer, Question } from '@/server/questions';
import { tr } from '@/strings/tr';

import styles from './questions.module.css';

type QuestionCardProps = {
  question: Question;
  /** Kartın üstünde, durumun önünde gösterilen satır (ör. veli sayfasında çocuğun rumuzu). */
  byline?: string;
  /** Cevabın başlığı; verilmezse "Gönüllünün cevabı", yazarı silinmişse "Gönüllü (artık aktif değil)". */
  answerTitle?: (answer: Answer) => string;
  /** Kartın altına eklenen içerik (ör. gönüllünün cevap formu). */
  children?: ReactNode;
};

const text = tr.questionCard;

export function defaultAnswerTitle(answer: Answer): string {
  return answer.tutor_id === null ? text.formerTutor : text.answerTitle;
}

/** Tek bir soru: durum, gönderilme zamanı, fotoğraf (imzalı adres), not ve cevaplar. Liste öğesi olarak çizilir. */
export function QuestionCard({ question, byline, answerTitle = defaultAnswerTitle, children }: QuestionCardProps) {
  return (
    <li className={styles.item}>
      {byline ? <p className={styles.byline}>{byline}</p> : null}
      <p className={styles.meta}>
        <span className={question.status === 'cevaplandi' ? styles.answered : styles.waiting}>
          {text.status[question.status]}
        </span>
        <span>{text.sentAt(formatDateTime(question.created_at))}</span>
      </p>
      {question.photo_url ? (
        // İmzalı adres kısa ömürlüdür ve her istekte değişir; next/image önbelleği burada işe yaramaz.
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.photo} src={question.photo_url} alt={text.photoAlt} referrerPolicy="no-referrer" />
      ) : (
        <p className={styles.help}>{text.photoMissing}</p>
      )}
      {question.note ? <p className={styles.note}>{question.note}</p> : null}
      {question.answers.map((answer) => (
        <section key={answer.id} className={styles.answer}>
          <h3 className={styles.answerTitle}>{answerTitle(answer)}</h3>
          <p className={styles.note}>{answer.body}</p>
        </section>
      ))}
      {children ? <div className={styles.cardForm}>{children}</div> : null}
    </li>
  );
}
