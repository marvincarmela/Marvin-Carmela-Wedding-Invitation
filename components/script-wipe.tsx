'use client';
import { useInView } from './type-on';

// Script-font text from the page pictures, cut out as a transparent PNG and revealed left to right in steps
// (like a typewriter) once it scrolls into view. See scripts.py notes in DESIGN-SYSTEM-NOTES.md.
export type ScriptItem = { name: string; src: string; x: number; y: number; w: number; h: number; n: number; ms: number; delay: number };

export function ScriptWipe({ item, boxStyle, label }: { item: ScriptItem; boxStyle?: React.CSSProperties; label?: string }) {
  // The wrapper is what gets observed (an element clipped by its own clip-path would never count as visible).
  const { ref, on } = useInView<HTMLSpanElement>(0.6);
  const box = (boxStyle ?? { left: `${item.x}%`, top: `${item.y}%`, width: `${item.w}%`, height: `${item.h}%` }) as React.CSSProperties;
  const anim = { ['--n' as string]: item.n, ['--dur' as string]: `${Math.max(500, item.n * item.ms)}ms`, ['--d' as string]: `${item.delay}ms` } as React.CSSProperties;
  return <span ref={ref} className="sw-box" style={box}>
    {label && <span className="ty-sr">{label}</span>}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className={`sw${on ? ' on' : ''}`} src={item.src} alt="" style={anim} draggable={false} />
  </span>;
}
