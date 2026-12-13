'use client';
import {CoupleNames} from './couple-names';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, Heart, Images, LogOut, ChevronRight } from './icons';
import {GuestLiveSync} from './guest-live-sync';
// Same two links as the floating menu on /home (the other pages are now part of the scrolling invitation).
const links=[{href:'/home',label:'Invitation',icon:Heart},{href:'/gallery',label:'Gallery',icon:Images}];
export function GuestShell({title,children,poster}:{title:string;children:React.ReactNode;poster?:boolean}) {
 const [open,setOpen]=useState(false);const path=usePathname();
 return <main className={`guest-app wedding-luxury-page${path==='/home'?' wedding-original-home':''}${path==='/invitation'?' wedding-invitation-page':''}${poster?' poster-page':''}`}><GuestLiveSync/><div className="guest-phone">
  <header className="guest-topbar"><Link className="top-back" href={path==='/home'?'/home':path.startsWith('/program/')?'/program':'/home'} aria-label="Go back"><span>←</span></Link><strong>{title}</strong><button className="menu-button" aria-label="Open navigation menu" onClick={()=>setOpen(true)}><Menu size={22}/></button></header>
  <div className="home-decor" aria-hidden="true"><i className="home-frame"/><img className="home-circles bl" src="/assets/design/rings-corner.svg" alt=""/><img className="home-rose tl" src="/assets/design/rose-top-left.png" alt=""/><img className="home-rose tr" src="/assets/design/rose-top-right.png" alt=""/><img className="home-rose br" src="/assets/design/rose-bottom-right.png" alt=""/></div>
  <div className="guest-main">{children}</div>
  <footer className="guest-footer"><img className="footer-heart" src="/assets/design/heart.svg" alt=""/><span>Marvin &amp; Carmela</span></footer>
 </div>
 {open&&<div className="drawer-backdrop" onClick={()=>setOpen(false)}><nav className="drawer" onClick={e=>e.stopPropagation()} aria-label="Guest navigation"><button className="drawer-close" onClick={()=>setOpen(false)} aria-label="Close menu">✕</button><div className="drawer-heading"><Heart size={30}/> <span>The Wedding of</span><b><CoupleNames text="Marvin & Carmela"/></b></div>{links.map(({href,label,icon:Icon})=><Link key={href} className={path===href?'drawer-link current':'drawer-link'} href={href} onClick={()=>setOpen(false)}><Icon size={18}/>{label}<ChevronRight size={15}/></Link>)}<form action="/api/guest/logout" method="post"><button className="drawer-link drawer-logout"><LogOut size={17}/>Logout</button></form></nav></div>}
 </main>;
}
export function SectionHeading({eyebrow,title,children}:{eyebrow?:string;title:string;children?:React.ReactNode}){
 return <div className="section-heading">{eyebrow&&<div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1><span className="flourish">─ ❦ ─</span>{children&&<p>{children}</p>}</div>;
}
