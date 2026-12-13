'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Volume2, VolumeX } from 'lucide-react';

type WeddingEffect = 'seal' | 'reveal' | 'success' | 'tap';
const SoundContext = createContext<{ playEffect:(effect:WeddingEffect)=>void }>({playEffect:()=>undefined});
const PREFERENCE_KEY = 'mc_wedding_sound_enabled'; // Music preference only; never auth.
export function WeddingAudioProvider({children}:{children:React.ReactNode}) {
  const path = usePathname();
  // No ambient loop / tap sounds on /admin, and none on /home and /gallery where the invitation plays its own song (GlobalSong = 10,000 Reasons).
  const isAdmin = path.startsWith('/admin') || path === '/home' || path === '/gallery';
  const adminRef = useRef(isAdmin);adminRef.current=isAdmin;
  const musicRef=useRef<HTMLAudioElement|null>(null);
  const activeEffects=useRef<Set<HTMLAudioElement>>(new Set());
  const [enabled,setEnabled]=useState(true);
  const [unlocked,setUnlocked]=useState(false);
  const enabledRef=useRef(true),unlockedRef=useRef(false);
  useEffect(()=>{
    let on=true;
    try{on=window.localStorage.getItem(PREFERENCE_KEY)!=='false'}catch{}
    enabledRef.current=on;setEnabled(on);
    const music=new Audio('/audio/wedding-ambient.ogg');music.loop=true;music.volume=0.16;music.preload='none';
    musicRef.current=music;
    return ()=>{music.pause();musicRef.current=null;for(const fx of activeEffects.current)fx.pause();activeEffects.current.clear()};
  },[]);
  const unlock=useCallback(()=>{
    unlockedRef.current=true;setUnlocked(true);
    if (!adminRef.current&&enabledRef.current&&musicRef.current?.paused)void musicRef.current.play().catch(()=>undefined);
  },[]);
  const playEffect=useCallback((effect:WeddingEffect)=>{
    if(adminRef.current||!enabledRef.current||!unlockedRef.current)return;
    const sound=new Audio(`/audio/${effect}.ogg`);sound.volume=effect==='tap'?.08:effect==='reveal'?.2:.24;
    activeEffects.current.add(sound);
    sound.addEventListener('ended',()=>activeEffects.current.delete(sound),{once:true});
    sound.addEventListener('error',()=>activeEffects.current.delete(sound),{once:true});
    void sound.play().catch(()=>activeEffects.current.delete(sound));
  },[]);
  useEffect(()=>{
    function gesture(){if(!unlockedRef.current)unlock()}
    function tap(event:PointerEvent){
      if(!(event.target instanceof Element)||adminRef.current)return;
      const el=event.target.closest('a,button');
      if(el&&!el.closest('[data-wedding-sound-special],[data-wedding-sound-toggle]'))playEffect('tap');
    }
    document.addEventListener('pointerdown',gesture,true);
    document.addEventListener('keydown',gesture,true);
    document.addEventListener('pointerdown',tap);
    return ()=>{document.removeEventListener('pointerdown',gesture,true);document.removeEventListener('keydown',gesture,true);document.removeEventListener('pointerdown',tap)};
  },[unlock,playEffect]);
  useEffect(()=>{if(isAdmin)musicRef.current?.pause();else if(unlockedRef.current&&enabledRef.current)void musicRef.current?.play().catch(()=>undefined)},[isAdmin]);
  // The PIN form starts the invitation song ('mc-song-start'): hand over from the ambient loop to it. If the PIN was wrong ('mc-song-cancel'), the ambient loop carries on.
  useEffect(()=>{
    const stop=()=>{musicRef.current?.pause()};
    const resume=()=>{if(!adminRef.current&&unlockedRef.current&&enabledRef.current)void musicRef.current?.play().catch(()=>undefined)};
    window.addEventListener('mc-song-start',stop);window.addEventListener('mc-song-cancel',resume);
    return ()=>{window.removeEventListener('mc-song-start',stop);window.removeEventListener('mc-song-cancel',resume)};
  },[]);
  function toggle(){
    const next=!enabledRef.current;enabledRef.current=next;setEnabled(next);
    try{window.localStorage.setItem(PREFERENCE_KEY,String(next))}catch{}
    if(!next){musicRef.current?.pause();for(const fx of activeEffects.current)fx.pause();activeEffects.current.clear()}
    else unlock();
  }
  return <SoundContext.Provider value={{playEffect}}>
    {children}
    {!isAdmin&&<button type="button" className="wedding-sound-toggle" data-wedding-sound-toggle
      onClick={toggle} title={enabled?'Mute wedding audio':'Turn on wedding audio'}
      aria-label={enabled?'Mute wedding music and sounds':'Turn on wedding music and sounds'} aria-pressed={enabled}>
      {enabled?<Volume2 size={20} aria-hidden="true"/>:<VolumeX size={20} aria-hidden="true"/>}
      <span>{enabled?(unlocked?'Music on':'Music ready'):'Music off'}</span>
    </button>}
  </SoundContext.Provider>
}
export function useWeddingAudio(){return useContext(SoundContext)}
