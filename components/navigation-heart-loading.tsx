'use client';
import {usePathname} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import {HeartLoader} from './heart-loader';

/** Shows immediate feedback for same-origin page navigation, including guest and admin links. */
export function NavigationHeartLoading(){
 const pathname=usePathname();
 const [loading,setLoading]=useState(false);
 const timeout=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>{
   setLoading(false);
   if(timeout.current)clearTimeout(timeout.current);
   const onClick=(event:MouseEvent)=>{
     if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
     const target=event.target;
     if(!(target instanceof Element))return;
     const anchor=target.closest('a[href]') as HTMLAnchorElement | null;
     if(!anchor||anchor.hasAttribute('download')||anchor.target==='_blank')return;
     const href=anchor.getAttribute('href');
     if(!href||href.startsWith('#')||href.startsWith('mailto:')||href.startsWith('tel:'))return;
     const next=new URL(anchor.href,window.location.href);
     if(next.origin!==window.location.origin||next.pathname===window.location.pathname&&next.search===window.location.search)return;
     setLoading(true);
     if(timeout.current)clearTimeout(timeout.current);
     timeout.current=setTimeout(()=>setLoading(false),12000);
   };
   document.addEventListener('click',onClick,true);
   const onPop=()=>setLoading(false);
   window.addEventListener('popstate',onPop);
   return ()=>{document.removeEventListener('click',onClick,true);window.removeEventListener('popstate',onPop);if(timeout.current)clearTimeout(timeout.current);};
 },[pathname]);
 return loading?<div className="wedding-navigation-loading" aria-label="Loading page"><HeartLoader/></div>:null;
}
