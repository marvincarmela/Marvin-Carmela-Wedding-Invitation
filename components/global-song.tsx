'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { SONG_AUDIO } from '@/lib/song';

// One audio player that lives in the root layout, so it can be started by the tap on the PIN screen's
// "Unlock My Invitation" button (a real user gesture - the only way phones allow sound to start by itself)
// and keeps playing when the page changes to /home. The floating button turns the music on/off; the choice is
// remembered on that device.
//
// Two separate sounds, two separate switches:
//  - OUTSIDE (splash, envelope, PIN): the soft ambient loop from WeddingAudioProvider, with its own "Music on/off" chip.
//  - INSIDE (/home, /gallery): this player = "10,000 Reasons". Logging in with the PIN ALWAYS starts it and turns the
//    inside switch back on, even when the guest had switched the outside music off (or had switched this song off
//    during an earlier visit). The ambient loop is paused at that moment (see the 'mc-song-start' event).
declare global { interface Window { mcSong?: { start(): void; cancel(): void } } }

const KEY = 'mc-song';
const readOff = () => { try { return localStorage.getItem(KEY) === 'off'; } catch { return false; } };
const saveOff = (off: boolean) => { try { localStorage.setItem(KEY, off ? 'off' : 'on'); } catch { /* ignore */ } };
const GUEST_PAGES = ['/home', '/gallery'];

export function GlobalSong() {
  const path = usePathname();
  const guestPage = GUEST_PAGES.includes(path);
  const guestPageRef = useRef(guestPage); guestPageRef.current = guestPage;
  const audio = useRef<HTMLAudioElement | null>(null);
  const want = useRef(true);       // the guest wants music
  const playing = useRef(false);
  const disarm = useRef<(() => void) | null>(null);
  const [on, setOn] = useState(true);
  const [mounted, setMounted] = useState(false);

  const play = () => { void audio.current?.play().catch(() => undefined); };
  const pause = () => { audio.current?.pause(); };
  const start = () => { if (want.current) play(); };
  const prevWant = useRef<boolean | null>(null); // what the guest had chosen before a PIN attempt, so a wrong PIN changes nothing
  const armTap = () => { // if the phone blocked automatic sound, the first tap anywhere starts it
    if (disarm.current || !want.current) return;
    const go = () => { if (want.current && !playing.current) play(); };
    const evs = ['pointerdown', 'touchend', 'keydown'];
    evs.forEach(e => window.addEventListener(e, go, { passive: true }));
    disarm.current = () => { evs.forEach(e => window.removeEventListener(e, go)); disarm.current = null; };
  };

  useEffect(() => {
    const a = new Audio(SONG_AUDIO);
    a.loop = true; a.preload = 'auto';
    a.addEventListener('playing', () => { playing.current = true; disarm.current?.(); });
    a.addEventListener('pause', () => { playing.current = false; });
    audio.current = a;
    const off = readOff(); want.current = !off; setOn(!off);
    window.mcSong = {
      // PIN form, "Unlock My Invitation" tap: the song is wanted from here on, whatever was switched off before.
      start: () => {
        prevWant.current = want.current;
        want.current = true; setOn(true); saveOff(false);
        window.dispatchEvent(new Event('mc-song-start')); // pauses the outside ambient music
        play();
      },
      // wrong PIN / network error: back to how things were (outside ambient music continues if it was on)
      cancel: () => {
        if (!guestPageRef.current) { pause(); if (audio.current) audio.current.currentTime = 0; }
        if (prevWant.current !== null) { want.current = prevWant.current; setOn(prevWant.current); saveOff(!prevWant.current); prevWant.current = null; }
        window.dispatchEvent(new Event('mc-song-cancel'));
      },
    };
    setMounted(true);
    return () => { delete window.mcSong; disarm.current?.(); a.pause(); a.removeAttribute('src'); a.load(); audio.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // arriving on /home or /gallery: try to play (sound may already have been started on the PIN screen)
  useEffect(() => {
    if (!guestPage || !want.current) return;
    start();
    const t = setTimeout(() => { if (!playing.current) armTap(); }, 1800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guestPage, mounted]);

  const toggle = () => {
    if (want.current && !playing.current) { play(); return; } // blocked earlier: a tap on the button starts it
    const next = !want.current;
    want.current = next; setOn(next); saveOff(!next);
    if (next) play(); else pause();
  };

  if (!mounted) return null;
  return createPortal(<>
    {guestPage && <button type="button" className={`music-fab${on ? '' : ' off'}`} onClick={toggle} aria-pressed={on} aria-label={on ? 'Turn the music off' : 'Turn the music on'}>
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 5 6 9H3v6h3l5 4z" />
        {on ? <><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></> : <><path d="m16 9 5 6" /><path d="m21 9-5 6" /></>}
      </svg>
      <span>{on ? 'Music on' : 'Music off'}</span>
    </button>}
  </>, document.body);
}
