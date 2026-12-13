'use client';
import { useEffect } from 'react';
// Records the first opening of the invitation (same call the old reveal screen made).
export function MarkOpened() {
  useEffect(() => { void fetch('/api/guest/opened', { method: 'POST' }).catch(() => {}); }, []);
  return null;
}
