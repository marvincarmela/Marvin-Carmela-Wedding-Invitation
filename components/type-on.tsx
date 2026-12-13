'use client';
import { createElement, useEffect, useRef, useState } from 'react';

// Text animations inspired by the Canva version of the invitation:
//  - <Typed>  letter-by-letter "typewriter" for the script text (names)
//  - <Rise>   soft rise + fade for normal text
// Both start when the text scrolls into view and play again every time it comes back into view; skipped for reduced motion.
export function useInView<T extends HTMLElement>(threshold = 0.55) {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setOn(true); return; }
    // Replays: starts when the text comes into view, resets once it has fully left the screen, so scrolling back plays it again.
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= threshold) setOn(true);
      else if (!e.isIntersecting) setOn(false);
    }, { threshold: [0, threshold], rootMargin: '0px 0px -6% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return { ref, on };
}

const vars = (o: Record<string, string | number>) => o as React.CSSProperties;

export function Typed({ text, delay = 0, speed = 65 }: { text: string; delay?: number; speed?: number }) {
  const { ref, on } = useInView<HTMLSpanElement>();
  let c = 0;
  return <span ref={ref} className={`ty${on ? ' on' : ''}`} style={vars({ '--d': `${delay}ms`, '--sp': `${speed}ms` })}>
    <span className="ty-sr">{text}</span>
    <span className="tg" aria-hidden="true">{text.split(' ').map((word, w) => <span key={w} className="tk">
      {w > 0 && ' '}
      <span className="tw">{Array.from(word).map((ch, i) => <span key={i} className="tc" style={vars({ '--c': c++ })}>{ch}</span>)}</span>
    </span>)}</span>
  </span>;
}

export function Rise({ as = 'div', className = '', delay = 0, children }: { as?: 'div' | 'p' | 'h2'; className?: string; delay?: number; children: React.ReactNode }) {
  const { ref, on } = useInView<HTMLElement>(0.3);
  return createElement(as, { ref, className: `rv ${className}${on ? ' on' : ''}`, style: vars({ '--d': `${delay}ms` }) }, children);
}

// Guest names: "A & B" is shown as A / & / B (the & centred on its own line); other long names wrap onto two lines.
function nameParts(name: string): string[] {
  const parts = name.split(/\s*&\s*/).map(p => p.trim()).filter(Boolean);
  return parts.length === 2 ? [parts[0], '&', parts[1]] : [name];
}
const longest = (parts: string[]) => {
  const words = parts.filter(p => p !== '&');
  if (parts.length === 1) { const n = parts[0].length; return n > 24 ? Math.ceil(n / 2) + 1 : n; }
  return Math.max(...words.map(w => w.length));
};
export function GuestName({ name, className, min, delay = 0, speed = 65 }: { name: string; className: string; min: number; delay?: number; speed?: number }) {
  const parts = nameParts(name);
  let at = delay;
  return <p className={className} style={vars({ '--len': Math.max(min, longest(parts)) })}>
    {parts.map((t, i) => {
      const d = at; at += t.length * speed;
      return t === '&'
        ? <span key={i} className="gn-amp"><Typed text="&" delay={d} speed={speed} /></span>
        : <span key={i} className="gn-line"><Typed text={t} delay={d} speed={speed} /></span>;
    })}
  </p>;
}
