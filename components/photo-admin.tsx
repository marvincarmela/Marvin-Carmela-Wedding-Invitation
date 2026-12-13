'use client';
import {useEffect,useState} from 'react';
import {api} from './admin-utils';
import {uploadWeddingImage,validateImage} from './cloudinary-upload';
import {BusyIndicator} from './busy-indicator';
type Photo={id:string;public_id:string;secure_url:string;title:string|null;album_name:string|null;is_published:boolean};
const LIMIT=100;
export function PhotoAdmin(){
 const [photos,setPhotos]=useState<Photo[]>([]),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[message,setMessage]=useState(''),[album,setAlbum]=useState('Wedding Memories');
 const [editing,setEditing]=useState<string|null>(null),[editForm,setEditForm]=useState({title:'',album_name:''});
 const [progress,setProgress]=useState({done:0,total:0,failed:0});
 const [bulkAlbum,setBulkAlbum]=useState('');
 const albums=Array.from(new Set(photos.map(p=>p.album_name?.trim()).filter((v):v is string=>Boolean(v)))).sort((a,b)=>a.localeCompare(b));
 const currentAlbum=albums.includes(bulkAlbum)?bulkAlbum:(albums[0]||'');
 const albumPhotos=photos.filter(photo=>photo.album_name?.trim()===currentAlbum);
 async function load(){const d=await api<{data:Photo[]}>('/api/admin/photos');setPhotos(d.data||[])}
 useEffect(()=>{void load().catch(e=>setMessage(String(e))).finally(()=>setLoading(false))},[]);
 async function run(task:()=>Promise<void>,success='Changes saved.'){setBusy(true);setProgress({done:0,total:0,failed:0});setMessage('');try{await task();await load();setMessage(success)}catch(e){setMessage(String(e))}finally{setBusy(false)}}
 async function upload(e:React.ChangeEvent<HTMLInputElement>){
  const files=Array.from(e.target.files||[]);if(!files.length)return;
  if(files.length>LIMIT){setMessage(`Choose at most ${LIMIT} photos per batch. You selected ${files.length}.`);e.target.value='';return;}
  try{files.forEach(validateImage)}catch(err){setMessage(String(err));e.target.value='';return;}
  setBusy(true);setMessage('');setProgress({done:0,total:files.length,failed:0});
  let completed=0,failed=0,firstError='';let next=0;
  async function worker(){while(next<files.length){const file=files[next++];try{
   const result=await uploadWeddingImage(file,'gallery');
   await api('/api/admin/photos','POST',{...result,title:file.name,album_name:album.trim()||'Wedding Memories'});
  }catch(error){failed++;if(!firstError)firstError=String(error)}finally{completed++;setProgress({done:completed,total:files.length,failed})}}}
  try{await Promise.all(Array.from({length:Math.min(3,files.length)},()=>worker()));await load();setMessage(failed?`${completed-failed} of ${files.length} photos uploaded. ${failed} failed. ${firstError}`:`All ${completed} photos uploaded as drafts. Publish them below to display to guests.`)}
  finally{setBusy(false);e.target.value=''}
 }
 async function replace(photo:Photo,e:React.ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];if(!file)return;
  setBusy(true);setMessage('');try{
   const image=await uploadWeddingImage(file,'gallery');
   const result=await api<{ok:boolean;warning?:string}>('/api/admin/media','POST',{target:'gallery',action:'replace',id:photo.id,image});
   await load();setMessage(result.warning||'Gallery photo replaced; title, album and publication status kept.');
  }catch(error){setMessage(`Unable to replace: ${String(error)}`)}finally{setBusy(false);e.target.value=''}
 }
 function beginEdit(photo:Photo){setEditing(photo.id);setEditForm({title:photo.title||'',album_name:photo.album_name||''})}
 async function saveEdit(photo:Photo){await run(async()=>{await api('/api/admin/photos','PATCH',{id:photo.id,title:editForm.title,album_name:editForm.album_name})});setEditing(null)}
 async function publishAll(){if(!currentAlbum)return;const drafts=albumPhotos.filter(p=>!p.is_published).length;if(!drafts)return;
  await run(async()=>{await api('/api/admin/photos/bulk','POST',{action:'publish',album_name:currentAlbum})},`All photos in "${currentAlbum}" are published.`);
 }
 async function deleteAll(){if(!currentAlbum||!albumPhotos.length)return;
  if(!confirm(`Permanently delete ALL ${albumPhotos.length} photos in "${currentAlbum}" from the gallery and Cloudinary? This cannot be undone. Photos in other albums and official program images will remain.`))return;
  await run(async()=>{
   let total=0;
   for(let batch=0;batch<Math.ceil(albumPhotos.length/10)+5;batch++){
    const result=await api<{deleted:number;remaining:number}>('/api/admin/photos/bulk','POST',{action:'delete',album_name:currentAlbum});
    total+=result.deleted;
    setMessage(`Deleted ${total} photo(s)…`);
    if(result.remaining===0)return;
    if(result.deleted===0)throw new Error(`Deletion stopped after ${total} photos. Check Cloudinary and retry for remaining images.`);
   }
   throw new Error('Batch limit reached. Recheck the album before retrying.');
  },`Album "${currentAlbum}" photos deleted.`);
 }
 return <div className="admin-panel"><h2>Wedding Photo Gallery</h2><p>Upload up to <strong>100 photos per selection</strong>. You can edit titles, album names, replace a photo, publish/unpublish, or delete it. JPG/PNG/WEBP/AVIF; each file up to 10 MB.</p>
 <div className="photo-upload"><label>Album Name<input disabled={busy} value={album} onChange={e=>setAlbum(e.target.value)}/></label><label className="upload-target" aria-label="Select wedding photos">＋ Choose Up to 100 Photos<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={e=>void upload(e)} disabled={busy}/></label></div>
 {!loading&&albums.length>0&&<div className="photo-bulk-actions">
   <label>Manage Album<select aria-label="Album for bulk actions" disabled={busy} value={currentAlbum} onChange={e=>setBulkAlbum(e.target.value)}>{albums.map(name=><option value={name} key={name}>{name}</option>)}</select></label>
   <div className="table-buttons"><button type="button" disabled={busy||!albumPhotos.some(p=>!p.is_published)} onClick={()=>void publishAll()}>Publish All</button><button type="button" className="danger" disabled={busy||albumPhotos.length===0} onClick={()=>void deleteAll()}>Delete All</button></div>
   <small>These actions affect only "{currentAlbum}" ({albumPhotos.length} photos), not other albums or official program images.</small>
  </div>}
 {busy&&progress.total>0&&<div className="upload-progress" role="status" aria-live="polite"><BusyIndicator label={`Processed ${progress.done} of ${progress.total} photos…`}/><progress max={progress.total} value={progress.done}/><small>{progress.failed?`${progress.failed} unsuccessful uploads`: 'Cloudinary uploads and database saves in progress.'}</small></div>}
 {loading?<BusyIndicator label="Loading gallery…"/>:<div className="admin-photo-grid">{photos.map(photo=><article className="photo-admin-card" key={photo.id}>
  <img src={photo.secure_url} alt={photo.title||'Wedding photo'} loading="lazy"/><div className="photo-admin-actions"><small>{photo.album_name||'Uncategorized'} · {photo.is_published?'Published':'Draft'}</small>
  {editing===photo.id?<div className="inline-editor"><label>Photo Title<input disabled={busy} value={editForm.title} onChange={e=>setEditForm(v=>({...v,title:e.target.value}))}/></label><label>Album Name<input disabled={busy} value={editForm.album_name} onChange={e=>setEditForm(v=>({...v,album_name:e.target.value}))}/></label><div className="table-buttons"><button disabled={busy} onClick={()=>void saveEdit(photo)}>{busy?'Saving…':'Save Text'}</button><button disabled={busy} onClick={()=>setEditing(null)}>Cancel</button></div></div>:<button disabled={busy} onClick={()=>beginEdit(photo)}>Edit Title / Album</button>}
  <label className="upload-target image-upload-field compact-image-uploader">Replace Photo<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={e=>void replace(photo,e)}/></label>
  <button disabled={busy} onClick={()=>void run(async()=>{await api('/api/admin/photos','PATCH',{id:photo.id,is_published:!photo.is_published})})}>{photo.is_published?'Unpublish':'Publish'}</button>
  <button className="danger" disabled={busy} onClick={()=>{if(confirm('Delete this photo from Cloudinary and the gallery?'))void run(async()=>{await api(`/api/admin/photos?id=${photo.id}`,'DELETE')})}}>Delete Photo</button>
  </div></article>)}</div>}
 {!loading&&photos.length===0&&<div className="empty-state">No gallery photos uploaded yet.</div>}{message&&<p className="admin-notice" role="status" aria-live="polite">{message}</p>}</div>;
}
