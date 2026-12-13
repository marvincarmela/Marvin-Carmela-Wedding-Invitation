'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// Plays the wedding song (YouTube player) automatically once the guest has entered the PIN and reached /home.
// Phones may block automatic sound; in that case the first tap anywhere starts it. The floating "Music on/off" button
// lets a guest switch it off (the choice is remembered on that device).
type YTPlayer = { playVideo(): void; pauseVideo(): void; destroy(): void };
type YTApi = { Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer };
declare global { interface Window { YT?: YTApi; onYouTubeIframeAPIReady?: () => void } }

const KEY = 'mc-song';
const readOff = () => { try { return localStorage.getItem(KEY) === 'off'; } catch { return false; } };
const saveOff = (off: boolean) => { try { localStorage.setItem(KEY, off ? 'off' : 'on'); } catch { /* ignore */ } };

function loadApi(): Promise<YTApi> {
  return new Promise(resolve => {
    if (window.YT && window.YT.Player) return resolve(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT as YTApi); };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true; document.head.appendChild(s);
    }
  });
}

export function SongPlayer({ id, title }: { id: string; title: string }) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const want = useRef(true);          // guest wants music
  const playing = useRef(false);
  const [on, setOn] = useState(true);
  const [mounted, setMounted] = useState(false);

  const start = useCallback(() => { try { player.current?.playVideo(); } catch { /* ignore */ } }, []);

  useEffect(() => {
    setMounted(true);
    const off = readOff();
    want.current = !off; setOn(!off);
    let dead = false;
    let cleanupTap: (() => void) | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;

    loadApi().then(YT => {
      if (dead || !host.current) return;
      player.current = new YT.Player(host.current, {
        videoId: id,
        width: '100%', height: '100%',
        playerVars: { autoplay: off ? 0 : 1, playsinline: 1, rel: 0, modestbranding: 1, loop: 1, playlist: id },
        events: {
          onReady: () => {
            if (!want.current) return;
            start();
            // If the browser blocked automatic sound, start on the first tap/key press instead.
            timer = setTimeout(() => {
              if (playing.current || !want.current) return;
              const go = () => { if (want.current && !playing.current) start(); };
              ['pointerdown', 'touchend', 'keydown'].forEach(e => window.addEventListener(e, go, { passive: true }));
              cleanupTap = () => ['pointerdown', 'touchend', 'keydown'].forEach(e => window.removeEventListener(e, go));
            }, 1800);
          },
          onStateChange: (e: { data: number }) => {
            playing.current = e.data === 1;
            if (e.data === 1 && cleanupTap) { cleanupTap(); cleanupTap = null; }
          },
        },
      });
    });

    return () => { dead = true; if (timer) clearTimeout(timer); cleanupTap?.(); try { player.current?.destroy(); } catch { /* ignore */ } player.current = null; };
  }, [id, start]);

  const toggle = () => {
    // If sound was blocked and nothing is playing yet, a tap on the button means "start it".
    if (want.current && !playing.current) { start(); return; }
    const next = !want.current;
    want.current = next; setOn(next); saveOff(!next);
    try { next ? player.current?.playVideo() : player.current?.pauseVideo(); } catch { /* ignore */ }
  };

  return <>
    <div className="st-card" aria-label={title}><div ref={host} /></div>
    {mounted && createPortal(
      <button type="button" className={`music-fab${on ? '' : ' off'}`} onClick={toggle} aria-pressed={on} aria-label={on ? 'Turn the music off' : 'Turn the music on'}>
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M11 5 6 9H3v6h3l5 4z" />
          {on ? <><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></> : <><path d="m16 9 5 6" /><path d="m21 9-5 6" /></>}
        </svg>
        <span>{on ? 'Music on' : 'Music off'}</span>
      </button>, document.body)}
  </>;
}
