'use client';
import { useEffect, useState } from 'react';

function parts(target: number) {
  const diff = Math.max(0, target - Date.now());
  const s = Math.floor(diff / 1000);
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60, done: diff === 0 };
}
const pad = (n: number) => String(n).padStart(2, '0');

export function Countdown({ date }: { date: string }) {
  const target = new Date(`${date}T00:00:00`).getTime();
  const [t, setT] = useState<ReturnType<typeof parts> | null>(null);
  useEffect(() => { setT(parts(target)); const id = window.setInterval(() => setT(parts(target)), 1000); return () => window.clearInterval(id); }, [target]);
  const v = t ?? { days: 0, hours: 0, minutes: 0, seconds: 0, done: false };
  return <div className="countdown" role="timer" aria-label="Countdown to the wedding">
    {t?.done ? <p className="countdown-done script">Today is the day! ♡</p> : <div className="countdown-grid">
      {([['Days', v.days], ['Hours', v.hours], ['Minutes', v.minutes], ['Seconds', v.seconds]] as const).map(([label, n]) =>
        <div key={label} className="countdown-cell"><b key={`${label}-${n}`} className="tick">{label === 'Days' ? n : pad(n)}</b><small>{label}</small></div>)}
    </div>}
  </div>;
}
