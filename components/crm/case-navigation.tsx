'use client';

import { useEffect, useRef, type Ref } from 'react';
import { Menu } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import { label } from '@/lib/crm/contracts';
import './glass-utilities.css';
import s from './crm.module.css';

export function CaseDetailTabs({ tabs, tab, onTab }: {
  tabs: readonly string[]; tab: string; onTab: (value: string) => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = viewport.current;
    const selected = row?.querySelector('[aria-checked="true"]');
    if (!row || !selected || row.scrollWidth <= row.clientWidth) return;
    const item = selected.getBoundingClientRect();
    const bounds = row.getBoundingClientRect();
    if (item.right > bounds.right) row.scrollLeft += item.right - bounds.right + 4;
    else if (item.left < bounds.left) row.scrollLeft -= bounds.left - item.left + 4;
  }, [tab]);

  return <div ref={viewport} className={s.detailTabs} data-crm-glass-ui="">
    <GlassTabs aria-label="Application detail sections" size="md" className={s.detailTabTrack}
      value={tab} onValueChange={onTab}
      options={tabs.map(value => ({ value, label: value === 'message' ? 'Client message' : label(value) }))} />
  </div>;
}

export function NavigationButton({ buttonRef, open, onOpen }: {
  buttonRef: Ref<HTMLButtonElement>; open: boolean; onOpen: () => void;
}) {
  return <GlassButton ref={buttonRef} size="lg" className={s.mobileMenu} pull={false}
    aria-expanded={open} aria-controls="crm-navigation" aria-label="Open navigation" onClick={onOpen}>
    <Menu aria-hidden="true" size={21} />
  </GlassButton>;
}
