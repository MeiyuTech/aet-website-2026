import type { HTMLAttributes } from 'react';
import { GlassCard } from '@/components/liquid-glass/glass-card';
import s from './status.module.css';

type StatusCardProps = Omit<HTMLAttributes<HTMLElement>, 'className'> & {
  as?: 'section' | 'aside' | 'div';
  surfaceClassName?: string;
};

export function StatusCard({ as: Container = 'section', surfaceClassName = s.card, children, ...props }: StatusCardProps) {
  return (
    <Container {...props} className={s.glassBackdrop} data-status-glass="">
      <GlassCard className={`${surfaceClassName} ${s.glassSurface}`} tint={0.78}>
        {children}
      </GlassCard>
    </Container>
  );
}
