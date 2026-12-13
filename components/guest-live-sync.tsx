'use client';
import {useEffect,useRef} from 'react';
import {useRouter} from 'next/navigation';
import {createClient} from '@supabase/supabase-js';

/**
 * Signals only: all wedding text and images continue to load from authenticated
 * server components. The public Realtime channel never carries private content.
 * The version check catches missed events and reconnections.
 */
export function GuestLiveSync(){
 const router=useRouter();
 const lastRevision=useRef<number|null>(null);
 const lastFallback=useRef(0);
 const pending=useRef(false);
 useEffect(()=>{
  let stopped=false;
  const refresh=()=>{if(!stopped&&document.visibilityState==='visible')router.refresh()};
  const check=async()=>{
   if(stopped||pending.current||document.visibilityState!=='visible')return;
   pending.current=true;
   try{
    const response=await fetch('/api/guest/content-version',{cache:'no-store',credentials:'same-origin'});
    if(response.status===401){router.replace('/pin');return;}
    if(!response.ok)throw new Error('Revision endpoint unavailable');
    const body=await response.json() as {revision:number};
    if(typeof body.revision!=='number')throw new Error('Invalid content version');
    if(lastRevision.current!==null&&lastRevision.current!==body.revision)refresh();
    lastRevision.current=body.revision;
   }catch{
    // Migration absent, temporary network issue, or interrupted request:
    // fallback to periodic data refresh without reloading the whole page.
    if(Date.now()-lastFallback.current>30_000){lastFallback.current=Date.now();refresh();}
   }finally{pending.current=false;}
  };
  void check();
  const timer=window.setInterval(()=>{void check()},30_000);
  const onFocus=()=>{void check()};
  window.addEventListener('focus',onFocus);
  window.addEventListener('online',onFocus);
  document.addEventListener('visibilitychange',onFocus);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const realtime=url&&key?createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}):null;
  const channel=realtime?.channel('mc_public_content',{config:{private:false}})
   .on('broadcast',{event:'content_changed'},()=>{refresh();void check()})
   .subscribe();
  return ()=>{
   stopped=true;
   window.clearInterval(timer);
   window.removeEventListener('focus',onFocus);
   window.removeEventListener('online',onFocus);
   document.removeEventListener('visibilitychange',onFocus);
   if(realtime&&channel)void realtime.removeChannel(channel);
  };
 },[router]);
 return null;
}
