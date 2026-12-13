'use client';
import { useEffect, useRef, useState } from 'react';
import { useInView } from './type-on';

// Soft fade-in the first time a block scrolls into view (skipped if already visible or reduced motion).
function useReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    setArmed(true);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.08 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return { ref, cls: `${armed ? ' armed' : ''}${shown ? ' shown' : ''}` };
}

// One full-width page of the invitation (a picture).
export function ScrollImage({ src, alt, eager, children }: { src: string; alt: string; eager?: boolean; children?: React.ReactNode }) {
  const { ref, cls } = useReveal();
  return <div ref={ref} className={`scroll-page${cls}`}>
    <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} />
    {children}
  </div>;
}

// A full-width page built in code (used for the final thank-you page).
export function ScrollBlock({ className = '', children }: { className?: string; children: React.ReactNode }) {
  const { ref, cls } = useReveal();
  return <div ref={ref} className={`scroll-page ${className}${cls}`}>{children}</div>;
}

// "Scroll to see the details" on page 1: tapping it glides down to the next page.
export function ScrollHint({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const { ref, on } = useInView<HTMLButtonElement>(0.3);
  function go() {
    const next = document.querySelector('.scroll-page')?.nextElementSibling;
    next?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
  return <button ref={ref} type="button" className={`scroll-hint-btn rv${on ? ' on' : ''}`} style={{ ['--d' as string]: `${delay}ms` } as React.CSSProperties} onClick={go}>{children}<svg viewBox="0 0 24 40" aria-hidden="true"><path d="M12 2 C11 14 13 24 12 34 M5 27 L12 36 L19 27" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>;
}
