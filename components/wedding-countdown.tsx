'use client';
import { useEffect, useState } from 'react';

// Live countdown to the ceremony, always in Philippine time (UTC+8, no daylight saving), so it is the same on every phone.
const CEREMONY = Date.parse('2027-01-08T13:00:00+08:00'); // 8 January 2027, 1:00 in the afternoon
const DAY_START = Date.parse('2027-01-08T00:00:00+08:00');
const DAY_END = Date.parse('2027-01-09T00:00:00+08:00');
const pad = (n: number) => String(n).padStart(2, '0');

export function WeddingCountdown() {
  // null until the page is running in the browser, so the server HTML and the first browser render are identical
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (now !== null && now >= DAY_END) {
    return (
      <div className="cd-card" role="status">
        <div className="cd-big">Thank you!</div>
        <div className="cd-small"><span className="cd-heart">♥</span> for celebrating our wedding with us <span className="cd-heart">♥</span></div>
      </div>
    );
  }
  if (now !== null && now >= CEREMONY) {
    return (
      <div className="cd-card" role="status">
        <div className="cd-big">It&apos;s our wedding day!</div>
        <div className="cd-small"><span className="cd-heart">♥</span> Thank you for being part of it <span className="cd-heart">♥</span></div>
      </div>
    );
  }
  if (now !== null && now >= DAY_START) {
    const left = Math.max(0, CEREMONY - now);
    const h = Math.floor(left / 3600000), m = Math.floor(left / 60000) % 60, s = Math.floor(left / 1000) % 60;
    return (
      <div className="cd-card" role="timer" aria-label={`The ceremony begins in ${h} hours, ${m} minutes and ${s} seconds`}>
        <div className="cd-big">Today is the day!</div>
        <div className="cd-small">The ceremony begins in <b>{pad(h)}:{pad(m)}:{pad(s)}</b></div>
      </div>
    );
  }

  const left = now === null ? null : Math.max(0, CEREMONY - now);
  const parts = left === null
    ? ['--', '--', '--', '--']
    : [Math.floor(left / 86400000), Math.floor(left / 3600000) % 24, Math.floor(left / 60000) % 60, Math.floor(left / 1000) % 60].map(pad);
  const labels = ['DAYS', 'HOURS', 'MINUTES', 'SECONDS'];
  return (
    <div className="cd-grid" role="timer" aria-label={left === null ? 'Countdown to the wedding' : `${parts[0]} days, ${parts[1]} hours, ${parts[2]} minutes and ${parts[3]} seconds until the wedding`}>
      {parts.map((v, i) => (
        <div className="cd-tile" key={labels[i]} aria-hidden="true">
          <span className="cd-num">{v}</span>
          <span className="cd-lbl">{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}
