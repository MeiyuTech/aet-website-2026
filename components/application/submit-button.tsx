'use client'

// Controlled application variant of Liquid Glass Action Button (MIT).
// Form validation and native form submission own the action lifecycle.
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties } from 'react'
import { Send } from 'lucide-react'
import { GlassLayer } from '@/components/liquid-glass/glass-layer'
import styles from './submit-button.module.css'

export type SubmitPhase = 'idle' | 'saving' | 'saved'
type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  phase: SubmitPhase
  label: string
  pendingLabel: string
  successLabel: string
}

const fade = (to: string) => `linear-gradient(${to},transparent,#000 8px,#000 calc(100% - 8px),transparent)`
const LABEL_MASK: CSSProperties = {
  maskImage: `${fade('to right')},${fade('to bottom')}`,
  maskComposite: 'intersect',
  WebkitMaskImage: `${fade('to right')},${fade('to bottom')}`,
  WebkitMaskComposite: 'source-in',
}

// When the action succeeds the glass swells once (GlassLayer's `pulse`): the label and the icon stretch with it.
const BEND: CSSProperties = { scale: 'var(--glass-bend, 1)' }

const svg = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const
const Spinner = () => (
  <svg {...svg} strokeWidth="2.5" data-glass-spin="">
    <path d="M21 12a9 9 0 1 1-6.22-8.56" />
  </svg>
)
const Check = () => (
  <svg {...svg} strokeWidth="2.5">
    <path data-glass-draw="" d="M4.5 12.75l6 6 9-13.5" />
  </svg>
)


export function ApplicationSubmitButton({phase, label, pendingLabel, successLabel, disabled, ...props}: Props) {
  const idle = phase === 'idle'
  const shown = idle ? label : phase === 'saving' ? pendingLabel : successLabel
  const sizer = useRef<HTMLSpanElement>(null)
  const [width, setWidth] = useState<number>()
  useEffect(() => {
    const el = sizer.current
    if (!el) return
    const observer = new ResizeObserver(() => setWidth(el.offsetWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return (
    <button type="submit" {...props} disabled={disabled || !idle} aria-busy={phase === 'saving'}
      aria-label={shown} data-glass-host="" data-glass-tempo="quick" data-state={phase} className={styles.action}>
      <GlassLayer material="tinted" droplet={idle ? 'apart' : 'merged'} pulse={phase === 'saved' ? 1 : 0} pulseHold={0.54} />
      <span aria-hidden className={styles.label} style={{ width, ...LABEL_MASK, ...BEND }}>
        <span ref={sizer} className={styles.sizer}>{shown}</span>
        <span key={phase}>{Array.from(shown, (char, i) => (
          <span key={i} data-glass-letter={idle ? undefined : ''} style={{ '--glass-c': i } as CSSProperties}>{char}</span>
        ))}</span>
      </span>
      <span aria-hidden className={styles.spacer} />
      <span aria-hidden data-glass-drop="" className={styles.drop} style={BEND}>
        <span key={phase} data-glass-in={idle ? undefined : ''}>
          {idle ? <Send /> : phase === 'saving' ? <Spinner /> : <Check />}
        </span>
      </span>
    </button>
  )
}
