'use client';

import { GlassInput, type GlassInputProps } from '@/components/liquid-glass/glass-input';
import s from './application.module.css';

const inputOptics = {
  shadow: 0.55,
  shadowSoftness: 0.65,
  shadowOffset: 0.3,
};

export function ApplicationInput(props: GlassInputProps) {
  return <div className={s.textField} data-focus-ring="">
    <GlassInput {...props} className="w-full" size="lg" clearable={false} optics={inputOptics} />
  </div>;
}
