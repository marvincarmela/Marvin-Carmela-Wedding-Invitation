'use client';
import { useEffect, useRef } from 'react';

// A short silent video inside a tilted photo frame. It starts by itself when the frame scrolls into view, loops forever and has
// no controls: touching it does nothing (it cannot be paused or played), so it just looks like a living photo.
export function PolaroidVideo({ src, poster, label, className = '', style }: { src: string; poster: string; label: string; className?: string; style?: React.CSSProperties }) {
  const box = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = vid.current, b = box.current;
    if (!v || !b) return;
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let inView = false;
    const kick = () => { if (inView && !reduce && v.paused) void v.play().catch(() => undefined); };
    const io = new IntersectionObserver(es => {
      for (const e of es) { inView = e.isIntersecting; if (inView) kick(); else v.pause(); }
    }, { threshold: 0.15, rootMargin: '120px 0px' });
    io.observe(b);
    // if the phone refuses to start it by itself (battery saver), the first touch anywhere starts it
    const touch = () => kick();
    window.addEventListener('touchend', touch, { passive: true });
    window.addEventListener('pointerdown', touch, { passive: true });
    // if anything pauses it while it is on screen, keep it going
    const onPause = () => { if (inView && !document.hidden) setTimeout(kick, 60); };
    v.addEventListener('pause', onPause);
    const onVis = () => { if (!document.hidden) kick(); };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect(); v.removeEventListener('pause', onPause);
      window.removeEventListener('touchend', touch); window.removeEventListener('pointerdown', touch);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return (
    <div ref={box} className={`pv ${className}`} style={style} role="img" aria-label={label}>
      <video ref={vid} src={src} poster={poster} muted loop playsInline preload="none" disablePictureInPicture disableRemotePlayback
        controlsList="nodownload nofullscreen noremoteplayback" tabIndex={-1} aria-hidden="true" />
    </div>
  );
}
