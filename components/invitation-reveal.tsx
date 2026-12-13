'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWeddingAudio } from './wedding-audio';

export function InvitationReveal({guestName}:{guestName:string}) {
  const router = useRouter();
  const { playEffect } = useWeddingAudio();
  const [phase,setPhase] = useState<'sealed'|'unsealing'|'lifting'|'ready'>('sealed');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const didFinish = useRef(false);

  const finish = useCallback(async () => {
    if (didFinish.current) return;
    didFinish.current = true;
    setBusy(true);setError('');
    try {
      const response = await fetch('/api/guest/opened', {method:'POST',headers:{'Content-Type':'application/json'}});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to finish opening your invitation.');
      router.replace('/home');router.refresh();
    } catch (e) {
      didFinish.current = false;setBusy(false);
      setError(e instanceof Error ? e.message : 'Please try again.');
    }
  },[router]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {setPhase('ready');return;}
    const t1=window.setTimeout(()=>{playEffect('seal');setPhase('unsealing')},250);
    const t2=window.setTimeout(()=>{playEffect('reveal');setPhase('lifting')},1150);
    const t3=window.setTimeout(()=>setPhase('ready'),2900);
    return ()=>{window.clearTimeout(t1);window.clearTimeout(t2);window.clearTimeout(t3)};
  },[playEffect]);

  useEffect(()=>{if(phase !== 'ready')return;const t=window.setTimeout(()=>{void finish()},900);return ()=>window.clearTimeout(t)},[phase,finish]);
  return <main className="opening-stage" aria-label="Opening wedding invitation">
    <div className={`opening-art reveal-scene reveal-${phase}`}>
      <div className="envelope-layer closed" aria-hidden="true"/>
      <div className="envelope-layer opened reveal-opened-reference" aria-hidden="true"/>
      <div className="reveal-backing" aria-hidden="true"/>
      <div className="reveal-letter" aria-label={`Wedding invitation for ${guestName}`}>
        <span className="letter-emblem" aria-hidden="true">♡</span>
        <span className="eyebrow">THE WEDDING OF</span>
        <strong><span className="cn-name">Marvin</span> <small className="cn-amp">&amp;</small> <span className="cn-name">Carmela</span></strong>
        <span className="letter-greeting">Dear {guestName},</span>
        <span className="letter-subtitle">With love, you are invited to celebrate with us.</span>
      </div>
      <div className="reveal-flap" aria-hidden="true"/>
      <div className="reveal-envelope-front" aria-hidden="true"/>
      <div className="reveal-seal" aria-hidden="true">♡</div>
      <div className="reveal-footer" role="status" aria-live="polite">
        {error ? <><p className="reveal-error">{error}</p><button className="opening-cta" onClick={()=>{void finish()}}>Try Again →</button></> :
         <><p>{busy ? 'Taking you to your invitation…' : 'Your invitation is opening…'}</p><button type="button" className="reveal-skip" onClick={()=>{void finish()}} disabled={busy}>Continue to Home →</button></>}
      </div>
    </div>
  </main>;
}
