'use client';

import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import s from './crm.module.css';

export function CopyApplicationId({ id }: { id: string }) {
  const [feedback, setFeedback] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => { setFeedback('idle'); }, [id]);
  useEffect(() => {
    if (feedback !== 'copied') return;
    const timer = setTimeout(() => setFeedback('idle'), 2000);
    return () => clearTimeout(timer);
  }, [feedback]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      setFeedback('copied');
    } catch {
      setFeedback('failed');
    }
  }

  return <div className={s.caseId}>
    <span>{id}</span>
    <button type="button" onClick={copy} aria-label="Copy application ID" title="Copy application ID">
      {feedback === 'copied' ? <Check size={15} /> : <Copy size={15} />}
    </button>
    <span className={s.srOnly} role="status">{feedback === 'copied' && 'Application ID copied.'}</span>
    {feedback === 'failed' && <small role="alert">Copy unavailable. Select and copy the ID.</small>}
  </div>;
}
