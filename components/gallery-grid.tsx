'use client';
import {useEffect,useMemo,useState} from 'react';
import {Images} from './icons';
type Photo={id:string;title:string|null;album_name:string|null;secure_url:string;sort_order:number};
export function GalleryGrid({photos}:{photos:Photo[]}){
 const albums=useMemo(()=>Array.from(new Set(photos.map(p=>(p.album_name||'Wedding Memories').trim()||'Wedding Memories'))).sort((a,b)=>a.localeCompare(b)),[photos]);
 const [album,setAlbum]=useState('All Photos');
 const [activeId,setActiveId]=useState<string|null>(null);
 const [saving,setSaving]=useState(false);
 const [saveError,setSaveError]=useState('');
 useEffect(()=>{if(album!=='All Photos'&&!albums.includes(album))setAlbum('All Photos')},[album,albums]);
 const visible=album==='All Photos'?photos:photos.filter(p=>((p.album_name||'Wedding Memories').trim()||'Wedding Memories')===album);
 const active=photos.find(p=>p.id===activeId)||null;
 useEffect(()=>{if(activeId&&!active)setActiveId(null)},[active,activeId]);
 async function savePhoto(photo:Photo){
  if(saving)return;
  setSaving(true);setSaveError('');
  try{
   const response=await fetch(`/api/guest/photos/${encodeURIComponent(photo.id)}/download`,{credentials:'same-origin',cache:'no-store'});
   if(!response.ok)throw new Error('Unable to save this photo. Please try again.');
   const blob=await response.blob();
   const filename=response.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1]||'wedding-photo.jpg';
   const url=URL.createObjectURL(blob);
   const link=document.createElement('a');link.href=url;link.download=filename;
   document.body.appendChild(link);link.click();link.remove();
   window.setTimeout(()=>URL.revokeObjectURL(url),30_000);
  }catch(error){setSaveError(error instanceof Error?error.message:'Could not save photo.')}
  finally{setSaving(false);}
 }
 if(!photos.length)return <div className="empty-state"><Images size={40}/><h2>Memories are on their way</h2><p>Wedding photos will appear once the host publishes them.</p></div>;
 return <>
  {albums.length>0&&<nav className="gallery-album-tabs" aria-label="Wedding photo albums">
   {['All Photos',...albums].map(name=><button type="button" key={name} className={'gallery-album-tab'+(album===name?' selected':'')} aria-pressed={album===name} onClick={()=>setAlbum(name)}>{name}</button>)}
  </nav>}
  <div className="gallery-grid">{visible.map(p=><button onClick={()=>{setActiveId(p.id);setSaveError('')}} className="gallery-thumb" key={p.id} aria-label={`Open photo: ${p.title||'Wedding memory'}`}><img loading="lazy" alt={p.title||'Wedding memory'} src={p.secure_url}/></button>)}</div>
  {active&&<div role="dialog" aria-modal="true" aria-label="Wedding photo preview" className="lightbox" onClick={()=>setActiveId(null)}>
   <button onClick={()=>setActiveId(null)} aria-label="Close image" className="lightbox-close">✕</button>
   <img src={active.secure_url} alt={active.title||'Wedding memory'}/>
   <p>{active.title||active.album_name||'Wedding memory'}</p>
   <div className="gallery-download-actions" onClick={event=>event.stopPropagation()}>
    <button type="button" disabled={saving} onClick={()=>void savePhoto(active)}>{saving?'Saving…':'↓ Save Photo'}</button>
    {saveError&&<small role="status">{saveError}</small>}
   </div>
  </div>}
 </>;
}
