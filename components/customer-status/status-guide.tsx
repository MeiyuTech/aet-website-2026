'use client';

import { useEffect, useState } from 'react';
import { CircleHelp, X } from 'lucide-react';
import type { Locale } from '@/i18n/routing';
import { statusCopy } from '@/lib/customer-status/copy';
import {
  GlassPopover, GlassPopoverClose, GlassPopoverContent, GlassPopoverTitle, GlassPopoverTrigger,
} from '@/components/liquid-glass/glass-popover';
import { StatusCard } from './status-card';
import s from './status.module.css';

export function StatusGuide({ locale }: { locale: Locale }) {
  const t = statusCopy[locale];
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 700px)');
    const update = () => setCompact(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const instructions = <>
    <ol>{t.steps.map((step, index) => (
      <li key={step}>
        <span aria-hidden="true">{index + 1}</span>
        <div><h3>{step}</h3><p>{t.descriptions[index]}</p></div>
      </li>
    ))}</ol>
    <p className={s.help}>{t.help}</p>
  </>;

  if (!compact) return (
    <StatusCard as="aside" surfaceClassName={s.aside}>
      <h2>{t.next}</h2>
      {instructions}
    </StatusCard>
  );

  return (
    <div className={s.guideDock} data-status-glass="">
      <GlassPopover>
        <GlassPopoverTrigger className={s.guideTrigger}>
          <CircleHelp aria-hidden="true" />{t.guide}
        </GlassPopoverTrigger>
        <GlassPopoverContent over="edge" side="top" align="end" className={s.guidePanel}>
          <div className={s.guideHeader}>
            <GlassPopoverTitle>{t.next}</GlassPopoverTitle>
            <GlassPopoverClose aria-label={t.closeGuide}><X aria-hidden="true" /></GlassPopoverClose>
          </div>
          <div className={s.guideBody}>{instructions}</div>
        </GlassPopoverContent>
      </GlassPopover>
    </div>
  );
}
