'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Menu, Heart, Images, LogOut, ChevronRight } from './icons';
import { CoupleNames } from './couple-names';
// Small floating menu button on top of the scrolling invitation.
export function FloatingMenu() {
  const [open, setOpen] = useState(false);
  return <>
    <button className="float-menu" aria-label="Open navigation menu" onClick={() => setOpen(true)}><Menu size={20} /></button>
    {open && <div className="drawer-backdrop" onClick={() => setOpen(false)}><nav className="drawer" onClick={e => e.stopPropagation()} aria-label="Guest navigation">
      <button className="drawer-close" onClick={() => setOpen(false)} aria-label="Close menu">✕</button>
      <div className="drawer-heading"><Heart size={30} /> <span>The Wedding of</span><b><CoupleNames text="Marvin & Carmela" /></b></div>
      <Link className="drawer-link current" href="/home" onClick={() => setOpen(false)}><Heart size={18} />Invitation<ChevronRight size={15} /></Link>
      <Link className="drawer-link" href="/gallery" onClick={() => setOpen(false)}><Images size={18} />Gallery<ChevronRight size={15} /></Link>
      <form action="/api/guest/logout" method="post"><button className="drawer-link drawer-logout"><LogOut size={17} />Logout</button></form>
    </nav></div>}
  </>;
}
