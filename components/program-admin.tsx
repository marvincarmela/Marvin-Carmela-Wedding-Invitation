'use client';
import {useCallback,useEffect,useState} from 'react';
import {api} from './admin-utils';
import {uploadWeddingImage,validateImage} from './cloudinary-upload';
import {BusyIndicator} from './busy-indicator';

type Event={id:string;title:string;description:string|null;start_time:string|null;end_time:string|null;sort_order:number;is_published:boolean};
type Venue={kind:'ceremony'|'reception';name:string|null;address:string|null;event_time:string|null;description:string|null;map_url:string|null;image_url:string|null};
type ProgramImage={id:string;title:string|null;secure_url:string;sort_order:number;is_published:boolean};
type EventForm={title:string;description:string;start_time:string;end_time:string};
const empty:EventForm={title:'',description:'',start_time:'',end_time:''};

export function ProgramAdmin(){
 const [events,setEvents]=useState<Event[]>([]),[venues,setVenues]=useState<Venue[]>([]),[pages,setPages]=useState<ProgramImage[]>([]);
 const [form,setForm]=useState<EventForm>(empty),[editingEvent,setEditingEvent]=useState<string|null>(null),[eventDraft,setEventDraft]=useState<EventForm>(empty);
 const [editingPage,setEditingPage]=useState<string|null>(null),[pageTitle,setPageTitle]=useState('');
 const [busy,setBusy]=useState(false),[initialLoading,setInitialLoading]=useState(true),[message,setMessage]=useState(''),[progress,setProgress]=useState({done:0,total:0});
 const load=useCallback(async()=>{const [a,b,c]=await Promise.all([api<{data:Event[]}>('/api/admin/program'),api<{data:Venue[]}>('/api/admin/venues'),api<{data:ProgramImage[]}>('/api/admin/program-images')]);setEvents((a.data||[]).sort((x,y)=>x.sort_order-y.sort_order));setVenues(b.data||[]);setPages((c.data||[]).sort((x,y)=>x.sort_order-y.sort_order))},[]);
 useEffect(()=>{void load().catch(e=>setMessage(String(e))).finally(()=>setInitialLoading(false))},[load]);
 async function run(task:()=>Promise<void>,success='Saved successfully.'){setBusy(true);setProgress({done:0,total:0});setMessage('');try{await task();await load();setMessage(success)}catch(e){setMessage(String(e))}finally{setBusy(false)}}
 async function uploadPages(e:React.ChangeEvent<HTMLInputElement>){const files=Array.from(e.target.files||[]);if(!files.length)return;
  if(files.length>50){setMessage('Choose at most 50 program images per batch.');e.target.value='';return;}
  try{files.forEach(validateImage)}catch(err){setMessage(String(err));e.target.value='';return;}
  setBusy(true);setMessage('');setProgress({done:0,total:files.length});let count=0;
  try{for(const file of files){const result=await uploadWeddingImage(file,'program');await api('/api/admin/program-images','POST',{...result,title:file.name,sort_order:pages.length+count});count++;setProgress({done:count,total:files.length})}await load();setMessage(`${count} program image(s) uploaded and published.`)}catch(err){setMessage(`${count} successful uploads. ${String(err)}`);await load()}finally{setBusy(false);e.target.value=''}
 }
 async function replacePage(page:ProgramImage,e:React.ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];if(!file)return;
  setBusy(true);setMessage('');try{
   const image=await uploadWeddingImage(file,'program');
   const result=await api<{ok:boolean;warning?:string}>('/api/admin/media','POST',{target:'program',action:'replace',id:page.id,image});
   await load();setMessage(result.warning||'Program page image replaced. Caption and order kept.');
  }catch(err){setMessage(String(err))}finally{setBusy(false);e.target.value=''}
 }
 const swapPage=async(index:number,delta:number)=>{const target=index+delta;if(target<0||target>=pages.length)return;await run(async()=>{
  const a=pages[index],b=pages[target];
  await api('/api/admin/program-images','PATCH',{id:a.id,sort_order:b.sort_order});
  await api('/api/admin/program-images','PATCH',{id:b.id,sort_order:a.sort_order});
 },'Program image order updated.')};
 const swapEvent=async(index:number,delta:number)=>{const target=index+delta;if(target<0||target>=events.length)return;await run(async()=>{
  const a=events[index],b=events[target];await api('/api/admin/program','PATCH',{id:a.id,sort_order:b.sort_order});await api('/api/admin/program','PATCH',{id:b.id,sort_order:a.sort_order});
 },'Event order saved.')};
 const startEventEdit=(event:Event)=>{setEditingEvent(event.id);setEventDraft({title:event.title,description:event.description||'',start_time:event.start_time||'',end_time:event.end_time||''})};
 async function saveEvent(){if(!editingEvent)return;const id=editingEvent;await run(async()=>{await api('/api/admin/program','PATCH',{id,...eventDraft})},'Program activity details saved.');setEditingEvent(null)}
 return <div className="admin-panel"><h2>Wedding Program — Pictures & Activities</h2>
  <p>Upload up to 50 official program-page images per batch. Guests scroll vertically through published pages. Each image can be replaced, renamed, reordered, hidden, or deleted.</p>
  <label className="upload-target program-upload-target">＋ Upload Program Images<input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={e=>void uploadPages(e)}/></label>
  {busy&&progress.total>0&&<div className="upload-progress" role="status"><BusyIndicator label={`Uploading program images ${progress.done} / ${progress.total}…`}/><progress value={progress.done} max={progress.total}/></div>}
  {initialLoading?<BusyIndicator label="Loading program and venues…"/>:<div className="program-admin-images">{pages.map((page,index)=><article className="program-admin-image-card" key={page.id}>
    <img src={page.secure_url} alt={page.title||`Program page ${index+1}`} loading="lazy"/>
    <div><strong>Page {index+1}</strong><small>{page.is_published?'Published':'Hidden'}</small>
      {editingPage===page.id?<div className="inline-editor"><label>Page Caption<input disabled={busy} value={pageTitle} onChange={e=>setPageTitle(e.target.value)}/></label><div className="table-buttons"><button disabled={busy} onClick={()=>void run(async()=>{await api('/api/admin/program-images','PATCH',{id:page.id,title:pageTitle});setEditingPage(null)})}>Save</button><button disabled={busy} onClick={()=>setEditingPage(null)}>Cancel</button></div></div>:<button disabled={busy} onClick={()=>{setEditingPage(page.id);setPageTitle(page.title||'')}}>Edit Caption</button>}
      <label className="upload-target image-upload-field compact-image-uploader">Replace Page Image<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={e=>void replacePage(page,e)}/></label>
      <div className="table-buttons"><button disabled={busy||index===0} title="Move earlier" onClick={()=>void swapPage(index,-1)}>↑</button><button disabled={busy||index===pages.length-1} title="Move later" onClick={()=>void swapPage(index,1)}>↓</button><button disabled={busy} onClick={()=>void run(async()=>{await api('/api/admin/program-images','PATCH',{id:page.id,is_published:!page.is_published})})}>{page.is_published?'Hide':'Publish'}</button><button disabled={busy} className="danger" onClick={()=>{if(confirm('Delete this program image from Cloudinary and Supabase?'))void run(async()=>{await api(`/api/admin/program-images?id=${page.id}`,'DELETE')})}}>Delete</button></div>
    </div></article>)}</div>}
  <h2>Venues — Ceremony & Reception</h2><p>Each venue has a separate image and editable location, address, time, description, and map link.</p>
  <div className="venue-admin-grid">{(['ceremony','reception'] as const).map(kind=><VenueForm key={kind} kind={kind} initial={venues.find(v=>v.kind===kind)} onSave={load}/>)}</div>
  <details className="legacy-timeline"><summary>Editable Text Timeline (used when no program pictures are published)</summary>
    <p>Update event titles, start/end times, descriptions, and display order. To display the text timeline to guests, hide all program pictures.</p>
    <form className="form-grid" onSubmit={e=>{e.preventDefault();void run(async()=>{await api('/api/admin/program','POST',{...form,sort_order:events.length+1,is_published:true});setForm(empty)})}}>
      <label>New Event Title<input required disabled={busy} value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))}/></label>
      <label>Start Time<input disabled={busy} placeholder="e.g. 3:00 PM" value={form.start_time} onChange={e=>setForm(v=>({...v,start_time:e.target.value}))}/></label>
      <label>End Time<input disabled={busy} placeholder="e.g. 4:30 PM" value={form.end_time} onChange={e=>setForm(v=>({...v,end_time:e.target.value}))}/></label>
      <label className="form-wide">Description<textarea disabled={busy} rows={3} value={form.description} onChange={e=>setForm(v=>({...v,description:e.target.value}))}/></label>
      <div className="form-wide"><button className="primary-button" disabled={busy}>{busy?<BusyIndicator label="Saving…"/>:'Add Event'}</button></div>
    </form>
    <div className="event-admin-list">{events.map((item,index)=><article key={item.id} className="event-admin-row">
      <b>{index+1}. {item.title}</b><span>{item.start_time||'No time'}{item.end_time?` – ${item.end_time}`:''}</span><small>{item.is_published?'Published':'Hidden'}</small>
      {editingEvent===item.id?<div className="inline-editor form-wide"><label>Activity Title<input disabled={busy} value={eventDraft.title} onChange={e=>setEventDraft(v=>({...v,title:e.target.value}))}/></label><label>Start Time<input disabled={busy} value={eventDraft.start_time} onChange={e=>setEventDraft(v=>({...v,start_time:e.target.value}))}/></label><label>End Time<input disabled={busy} value={eventDraft.end_time} onChange={e=>setEventDraft(v=>({...v,end_time:e.target.value}))}/></label><label>Description<textarea disabled={busy} rows={3} value={eventDraft.description} onChange={e=>setEventDraft(v=>({...v,description:e.target.value}))}/></label><div className="table-buttons"><button disabled={busy||!eventDraft.title.trim()} onClick={()=>void saveEvent()}>Save Activity</button><button disabled={busy} onClick={()=>setEditingEvent(null)}>Cancel</button></div></div>:<p>{item.description||'No description'}</p>}
      <div className="table-buttons"><button disabled={busy||index===0} onClick={()=>void swapEvent(index,-1)}>↑</button><button disabled={busy||index===events.length-1} onClick={()=>void swapEvent(index,1)}>↓</button><button disabled={busy} onClick={()=>startEventEdit(item)}>Edit All Details</button><button disabled={busy} onClick={()=>void run(async()=>{await api('/api/admin/program','PATCH',{id:item.id,is_published:!item.is_published})})}>{item.is_published?'Hide':'Publish'}</button><button className="danger" disabled={busy} onClick={()=>{if(confirm('Delete event?'))void run(async()=>{await api(`/api/admin/program?id=${item.id}`,'DELETE')})}}>Delete</button></div>
    </article>)}</div>
   </details>
  {busy&&<BusyIndicator label="Processing your changes…"/>}
  {message&&<p role="status" aria-live="polite" className="admin-notice">{message}</p>}
 </div>;
}

function VenueForm({kind,initial,onSave}:{kind:'ceremony'|'reception';initial?:Venue;onSave:()=>Promise<void>}){
 const [values,setValues]=useState<Record<string,string>>({}),[notice,setNotice]=useState(''),[saving,setSaving]=useState(false);
 useEffect(()=>{setValues({name:initial?.name||'',address:initial?.address||'',event_time:initial?.event_time||'',description:initial?.description||'',map_url:initial?.map_url||'',image_url:initial?.image_url||''})},[initial]);
 async function save(e:React.FormEvent){e.preventDefault();setSaving(true);setNotice('');try{
  const {image_url,...textValues}=values;
  await api('/api/admin/venues','PATCH',{kind,...textValues});await onSave();setNotice('Venue name, address, time, and description saved.');
 }catch(e){setNotice(String(e))}finally{setSaving(false)}}
 async function upload(e:React.ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];if(!file)return;
  setSaving(true);setNotice('');try{const image=await uploadWeddingImage(file,kind);
   const result=await api<{ok:boolean;warning?:string}>('/api/admin/media','POST',{target:kind,action:'replace',image});
   setValues(v=>({...v,image_url:image.secure_url}));await onSave();setNotice(result.warning||'New venue picture saved.');
  }catch(e){setNotice(String(e))}finally{setSaving(false);e.target.value=''}}
 async function remove(){if(!confirm(`Remove the ${kind} venue picture? Venue details will remain.`))return;
  setSaving(true);setNotice('');try{const result=await api<{ok:boolean;warning?:string}>('/api/admin/media','POST',{target:kind,action:'remove'});
   setValues(v=>({...v,image_url:''}));await onSave();setNotice(result.warning||'Venue picture removed.');
  }catch(e){setNotice(String(e))}finally{setSaving(false)}}
 return <form onSubmit={save} className="venue-admin-form" aria-busy={saving}><h3>Wedding {kind==='ceremony'?'Ceremony':'Reception'}</h3>
 {values.image_url?<img className="venue-admin-preview" src={values.image_url} alt={`${kind} venue preview`}/>:<p className="empty-state">No venue picture uploaded yet.</p>}
 <label className="upload-target image-upload-field">{values.image_url?'Replace Venue Picture':`Upload ${kind} Picture`}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={saving} onChange={e=>void upload(e)}/></label>
 {values.image_url&&<button type="button" className="secondary-action danger-outline" disabled={saving} onClick={()=>void remove()}>Remove Venue Picture</button>}
 {[{key:'name',label:'Venue Name'},{key:'address',label:'Complete Address'},{key:'event_time',label:'Event Time (e.g. 3:00 PM)'},{key:'description',label:'Venue Description'},{key:'map_url',label:'Google Maps HTTPS URL'}].map(x=><label key={x.key}>{x.label}{x.key==='description'?<textarea rows={3} disabled={saving} value={values[x.key]||''} onChange={e=>setValues(v=>({...v,[x.key]:e.target.value}))}/>:<input disabled={saving} value={values[x.key]||''} onChange={e=>setValues(v=>({...v,[x.key]:e.target.value}))}/>}</label>)}
 <button className="primary-button" disabled={saving}>{saving?<BusyIndicator label="Saving / uploading…"/>:`Save ${kind==='ceremony'?'Ceremony':'Reception'} Details`}</button>
 {notice&&<small role="status" aria-live="polite">{notice}</small>}</form>;
}
