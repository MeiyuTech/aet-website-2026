'use client';

import { CalendarDays } from 'lucide-react';
import { useRef, useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { applicationCopy } from '@/lib/application/copy';
import { GlassDateReel } from '@/components/liquid-glass/glass-date-reel';
import { GlassPopover, GlassPopoverClose, GlassPopoverContent, GlassPopoverTitle, GlassPopoverTrigger } from '@/components/liquid-glass/glass-popover';
import s from './application.module.css';

type Props = {
  mode: 'date' | 'month';
  compact: boolean;
  id: string;
  label: string;
  locale: Locale;
  value: string;
  invalid: boolean;
  onChange: (value: string) => void;
};

export function ApplicationDatePicker({ mode, compact, id, label, locale, value, invalid, onChange }: Props) {
  const c = applicationCopy[locale];
  const readSelection = useRef<() => string | null>(null);
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  const [selectionError, setSelectionError] = useState(false);
  const isBirthDate = mode === 'date';
  const today = new Date().toISOString().slice(0, 10);
  const minimum = isBirthDate ? '0001-01-01' : '1900-01-01';
  const maximum = isBirthDate ? today : (Number(today.slice(0, 4)) + 5) + '-12-31';
  const fullValue = isBirthDate ? value : value + '-01';
  const date = new Date(fullValue + 'T00:00:00Z');
  const valid = Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === fullValue
    && fullValue >= minimum && fullValue <= maximum;
  // Older education drafts may contain only the year or only the month.
  const [year, month] = value.split('-');
  const yearSeed = /^\d{4}$/.test(year) && year >= minimum.slice(0, 4) && year <= maximum.slice(0, 4) ? year : today.slice(0, 4);
  const monthSeed = /^(0[1-9]|1[0-2])$/.test(month) ? month : today.slice(5, 7);
  const initial = valid ? fullValue : isBirthDate ? today : yearSeed + '-' + monthSeed + '-01';
  const display = valid
    ? new Intl.DateTimeFormat(locale, { year: 'numeric', month: compact ? 'short' : 'long', day: isBirthDate ? 'numeric' : undefined, timeZone: 'UTC' }).format(date)
    : isBirthDate ? c.chooseDate : compact ? c.monthAndYear : c.chooseMonth;

  function confirm() {
    const selection = readSelection.current?.();
    if (!selection || selection < minimum || selection > maximum) {
      setSelectionError(true);
      return;
    }
    onChange(isBirthDate ? selection : selection.slice(0, 7));
    setOpen(false);
  }

  function changeOpen(next: boolean) {
    // A closing glass popover stays mounted briefly for its exit animation.
    if (next) setSession(current => current + 1);
    setSelectionError(false);
    setOpen(next);
  }

  return <GlassPopover open={open} onOpenChange={changeOpen}>
    <GlassPopoverTrigger id={id} type="button" className={s.monthTrigger}
      aria-label={label + ' · ' + display} aria-invalid={invalid} aria-describedby={invalid ? id + '-error' : undefined}>
      <CalendarDays aria-hidden="true" />{display}
    </GlassPopoverTrigger>
    <GlassPopoverContent over="edge" align="start" className={s.monthPopup}>
      <GlassPopoverTitle>{label}</GlassPopoverTitle>
      <GlassDateReel key={session} mode={mode} locale={locale} aria-label={label} defaultValue={initial}
        onValueChange={() => setSelectionError(false)} min={minimum} max={maximum} readSelection={readSelection} intro={false} className={s.monthWheel} />
      {selectionError && <p role="alert" className={s.fieldError}>{isBirthDate ? c.invalidBirthDate : c.invalidDate}</p>}
      <div className={s.monthActions}>
        {isBirthDate && value && <GlassPopoverClose type="button" onClick={() => onChange('')}>{c.clearDate}</GlassPopoverClose>}
        <GlassPopoverClose type="button">{c.cancelDate}</GlassPopoverClose>
        <button type="button" className={s.dateConfirm} onClick={confirm}>{c.confirmDate}</button>
      </div>
    </GlassPopoverContent>
  </GlassPopover>;
}
