'use client';
import { useEffect, useRef } from 'react';
// Fades a section in once as it scrolls into view. Content stays visible without JS / with reduced motion.
export function Reveal({ id, className = '', children }: { id?: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return; // already on screen: no flash
    el.classList.add('reveal-armed');
    const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { el.classList.add('reveal-in'); io.disconnect(); } }), { threshold: 0.08 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <section ref={ref} id={id} className={`scroll-section ${className}`}>{children}</section>;
}
