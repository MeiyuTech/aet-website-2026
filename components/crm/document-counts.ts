'use client';
import { useEffect, useRef, useState } from 'react';
import type { WorkspaceSnapshot } from '@/lib/crm/contracts';
import { loadPreviewDocumentCounts } from '@/lib/crm/document-counts';

type DocumentRows = Pick<WorkspaceSnapshot, 'rows' | 'liveData'>;

export function usePreviewDocumentCounts(snapshot: DocumentRows | null, enabled: boolean, queryKey: string) {
  const completed = useRef(new Map<string, number | null>());
  const [counts, setCounts] = useState<Record<string, number | null>>({});
  useEffect(() => {
    completed.current.clear();
    setCounts({});
  }, [queryKey]);
  useEffect(() => {
    if (!enabled || !snapshot || snapshot.liveData) return;
    const controller = new AbortController();
    const ids = snapshot.rows
      .filter((row) => row.kind === 'formal' && row.intakeVersion === 2 && !completed.current.has(row.id))
      .map((row) => row.id);
    void loadPreviewDocumentCounts(ids, controller.signal, (id, count) => {
      completed.current.set(id, count);
      setCounts((previous) => ({ ...previous, [id]: count }));
    });
    return () => controller.abort();
  }, [snapshot, enabled, queryKey]);
  return counts;
}
