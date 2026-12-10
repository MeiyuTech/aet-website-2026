'use client';

import type { Locale } from '@/i18n/routing';
import { applicationCopy } from '@/lib/application/copy';
import { GlassInput, type GlassInputProps } from '@/components/liquid-glass/glass-input';
import s from './application.module.css';

type Props = GlassInputProps & { locale: Locale; label: string };

export function ApplicationInput({ locale, label, ...props }: Props) {
  return <div className={s.textField} data-focus-ring="">
    <GlassInput {...props} className="w-full" size="lg"
      clearLabel={applicationCopy[locale].clearField.replace('{field}', label)} />
  </div>;
}
