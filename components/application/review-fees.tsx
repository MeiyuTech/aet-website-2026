import type { ReactNode } from 'react';
import s from './application.module.css';

export function FeeHeading({ label, amount }: { label: ReactNode; amount: ReactNode }) {
  return <div className={s.feeLineHeading}><strong>{label}</strong><span>{amount}</span></div>;
}

export function FeeTotal({ label, amount }: { label: string; amount: ReactNode }) {
  return <div className={s.quoteTotal}><span>{label}</span><strong>{amount}</strong></div>;
}
