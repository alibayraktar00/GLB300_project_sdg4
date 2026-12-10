import { Icon } from '@/components/Icon';

import styles from './questions.module.css';

/** Alanın altındaki hata metni; alan `aria-describedby` ile bu `id`'ye bağlanır. */
export function FieldError({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} className={styles.error}>
      <Icon name="error" size="sm" />
      <span>{children}</span>
    </p>
  );
}
