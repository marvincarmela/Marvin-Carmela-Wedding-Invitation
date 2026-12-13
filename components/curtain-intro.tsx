'use client';
import { useEffect, useRef, useState } from 'react';
import { PinForm } from './pin-form';
import { useWeddingAudio } from './wedding-audio';

type Stage = 'closed' | 'opening' | 'open';

// Closed floral doors tied with a bow -> tap the bow -> bow loosens, doors swing open -> the existing PIN screen is revealed.
export function CurtainIntro({ configured }: { configured: boolean }) {
  const { playEffect } = useWeddingAudio();
  const [stage, setStage] = useState<Stage>('closed');
  const timer = useRef<number | null>(null);

  function openDoors() {
    if (stage !== 'closed') return;
    playEffect('reveal');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setStage('open'); return; }
    setStage('opening');
    // Safety net in case animationend never fires (background tab etc.).
    timer.current = window.setTimeout(() => setStage('open'), 3800);
  }
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  return <main className={`curtain-stage curtain-${stage}`} aria-label="Wedding welcome">
    {/* PIN screen sits behind the doors and only becomes interactive once they are open */}
    <div className="curtain-pin entry-page" aria-hidden={stage !== 'open'} {...(stage !== 'open' ? { inert: true } : {})}>
      <div className="entry-card"><PinForm configured={configured} /></div>
    </div>

    {stage !== 'open' && <>
      <div className="gate gate-left" aria-hidden="true" onAnimationEnd={() => stage === 'opening' && setStage('open')}>
        <img className="curtain-rose tl" src="/assets/design/door-florals.png" alt="" />
        <img className="curtain-rose bl" src="/assets/design/door-florals.png" alt="" />
      </div>
      <div className="gate gate-right" aria-hidden="true">
        <img className="curtain-rose tr" src="/assets/design/door-florals.png" alt="" />
        <img className="curtain-rose br" src="/assets/design/door-florals.png" alt="" />
      </div>
      <div className="gate-hero">
        <div className="curtain-eyebrow">THE WEDDING OF</div>
        <h1 className="script"><span className="cn-name">Marvin</span><span className="cn-amp">&amp;</span><span className="cn-name">Carmela</span></h1>
      </div>
      <button type="button" className="gate-bow" onClick={openDoors} disabled={stage !== 'closed'} aria-label="Open the invitation" data-wedding-sound-special>
        <svg viewBox="0 0 300 340" aria-hidden="true"><defs><linearGradient id="gb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fbf3e2"/><stop offset=".6" stopColor="#f1e2c6"/><stop offset="1" stopColor="#e2cfa8"/></linearGradient><linearGradient id="gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#e6d4b0"/><stop offset=".45" stopColor="#fbf4e4"/><stop offset="1" stopColor="#e9d8b6"/></linearGradient></defs><g style={{ filter: "drop-shadow(0 5px 7px rgba(120,80,40,.25))" }}><path d="M136 150 C122 215 104 272 76 334 L104 326 L124 340 C148 286 158 222 156 160Z" fill="url(#gb)"/><path d="M164 150 C178 215 196 272 224 334 L196 326 L176 340 C152 286 142 222 144 160Z" fill="url(#gb)"/><path d="M144 112 C112 36 36 20 12 54 C2 102 44 152 138 138Z" fill="url(#gl)"/><path d="M156 112 C188 36 264 20 288 54 C298 102 256 152 162 138Z" fill="url(#gl)"/><path d="M132 120 C98 84 56 66 30 74 M126 128 C94 112 58 106 36 112" stroke="#d3bd96" strokeWidth="2" fill="none" opacity=".7"/><path d="M168 120 C202 84 244 66 270 74 M174 128 C206 112 242 106 264 112" stroke="#d3bd96" strokeWidth="2" fill="none" opacity=".7"/><path d="M146 160 C140 205 130 250 112 296 M154 160 C160 205 170 250 188 296" stroke="#d3bd96" strokeWidth="1.6" fill="none" opacity=".6"/><rect x="122" y="104" width="56" height="48" rx="18" fill="url(#gb)"/><path d="M128 116 Q150 106 172 116 M130 138 Q150 146 170 138" stroke="#d3bd96" strokeWidth="2" fill="none" opacity=".75"/></g></svg>
      </button>
      <div className="gate-tap">TAP TO OPEN</div>
    </>}
  </main>;
}
