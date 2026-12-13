'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PinForm } from './pin-form';
import { useWeddingAudio } from './wedding-audio';

type Phase = 'closed' | 'opening' | 'open';

// Timing (ms) - keep in sync with envelope.css transitions.
const OPENING_MS = 1900;

/**
 * First-visit ceremony: "A love letter from Marvin & Carmela".
 * Click the envelope -> the seal fades, the flap swings open (3D), the letter slides out,
 * the envelope drops away and the letter (with the PIN form) settles in the middle of the screen.
 * The PIN form is the same PinForm used on /pin, so login / music start / redirect are unchanged.
 */
export function LockedEnvelope({ configured }: { configured: boolean }) {
  const { playEffect } = useWeddingAudio();
  const [phase, setPhase] = useState<Phase>('closed');
  const stageRef = useRef<HTMLElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const letterRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);

  // Measure the letter and publish the distances the CSS transitions need.
  const measure = useCallback(() => {
    const stage = stageRef.current, box = boxRef.current, letter = letterRef.current;
    if (!stage || !box || !letter) return;
    const h = letter.offsetHeight, eh = box.offsetHeight, top0 = letter.offsetTop;
    const s0 = 0.9;
    const vh = window.innerHeight;
    const rise = Math.max(h * s0 + top0 - eh * 0.8, eh * 0.55);
    // keep a 56px band free at the top for the Back button
    const s1 = Math.max(0.7, Math.min(1.12, (vh - 56 - 16) / h));
    const finalTop = Math.max(56, (vh - h * s1) / 2);
    const envTop = box.getBoundingClientRect().top;
    stage.style.setProperty('--rise', `${Math.round(rise)}px`);
    stage.style.setProperty('--sc-final', s1.toFixed(3));
    stage.style.setProperty('--ty-final', `${Math.round(finalTop - (envTop + top0))}px`);
  }, []);

  const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function open() {
    if (phase !== 'closed') return;
    playEffect('seal');
    measure();
    setPhase('opening');
    timer.current = window.setTimeout(() => {
      measure();
      setPhase('open');
      playEffect('reveal');
    }, reduced() ? 40 : OPENING_MS);
  }
  function close() {
    if (timer.current) window.clearTimeout(timer.current);
    setPhase('closed');
  }

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (phase !== 'open') return;
    const onResize = () => measure();
    window.addEventListener('resize', onResize);
    // Move keyboard / screen-reader focus onto the letter once it has arrived (no auto-focus on the PIN field so the phone keyboard does not pop up by itself).
    const t = window.setTimeout(() => letterRef.current?.focus({ preventScroll: true }), reduced() ? 60 : 1500);
    return () => { window.removeEventListener('resize', onResize); window.clearTimeout(t); };
  }, [phase, measure]);

  return <main ref={stageRef} className={`env-stage is-${phase}`}>
    <div className="env-bg" aria-hidden="true" />
    {phase === 'open' && <button type="button" className="env-close" onClick={close}>← Back</button>}

    <header className="env-intro">
      <p className="env-eyebrow">A LOVE LETTER FROM</p>
      {/* Same hand-lettered "Marvin & Carmela" picture as the top of /home (cut out of the reference video). */}
      <h1 className="env-names"><img src="/assets/flow/script-title.webp" alt="Marvin & Carmela" draggable={false} /></h1>
    </header>

    <div className="env-box" ref={boxRef}>
      <div className="env-part env-shadow" aria-hidden="true" />
      <img className="env-part env-back" src="/assets/envelope/env-back.webp" alt="" draggable={false} />

      <div className="env-letter-clip">
        <div
          className="env-letter"
          ref={letterRef}
          tabIndex={-1}
          role="region"
          aria-label="Enter your invitation PIN"
          aria-hidden={phase !== 'open'}
          inert={phase !== 'open' ? true : undefined}
        >
          <PinForm configured={configured} />
        </div>
      </div>

      <img className="env-part env-front" src="/assets/envelope/env-front.webp" alt="" draggable={false} />

      <div className="env-flap" aria-hidden="true">
        <img className="env-flap-face env-flap-out" src="/assets/envelope/env-flap.webp" alt="" draggable={false} />
        <img className="env-flap-face env-flap-in" src="/assets/envelope/env-flap-in.webp" alt="" draggable={false} />
      </div>

      <span className="env-seal" aria-hidden="true">
        <svg viewBox="0 0 100 100" width="100%" height="100%">
          <defs>
            <radialGradient id="envWax" cx="38%" cy="32%" r="75%">
              <stop offset="0" stopColor="#fbf3e6" />
              <stop offset=".55" stopColor="#ecdcc3" />
              <stop offset="1" stopColor="#cdb48f" />
            </radialGradient>
            <radialGradient id="envWaxIn" cx="62%" cy="68%" r="75%">
              <stop offset="0" stopColor="#f6ead6" />
              <stop offset="1" stopColor="#d9c3a0" />
            </radialGradient>
          </defs>
          <path fill="url(#envWax)" d="M50 3c6 0 9 5 15 6s11-1 15 4 1 11 5 16 10 7 10 13-6 8-8 14 1 11-4 15-11 1-16 4-8 8-14 8-9-5-15-8-11 0-16-4-2-9-4-15-8-8-8-14 6-8 10-13 0-11 5-16 9-3 15-4S44 3 50 3z" />
          <circle cx="50" cy="50" r="31" fill="url(#envWaxIn)" stroke="#c9ad84" strokeWidth="1.4" />
          <circle cx="50" cy="50" r="27.5" fill="none" stroke="#fff6e8" strokeOpacity=".7" strokeWidth="1" />
          <text x="50" y="58" textAnchor="middle" className="env-seal-text">M&amp;C</text>
        </svg>
      </span>

      <button type="button" className="env-hit" onClick={open} disabled={phase !== 'closed'} data-wedding-sound-special aria-label="Click the envelope to open it and enter your invitation PIN">
        <span className="visually-hidden">Open envelope</span>
      </button>
    </div>

    <p className="env-hint">CLICK ENVELOPE TO OPEN</p>
  </main>;
}
