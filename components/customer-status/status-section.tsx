import type { ComponentPropsWithoutRef } from 'react';
import s from './status.module.css';

export function StatusSection(props: ComponentPropsWithoutRef<'section'>) {
  return <section {...props} className={s.card} data-status-glass="" />;
}
