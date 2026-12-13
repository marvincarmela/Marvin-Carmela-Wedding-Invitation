'use client';
import {useEffect,useState} from 'react';
import {api} from './admin-utils';
import {uploadWeddingImage} from './cloudinary-upload';
import {BusyIndicator} from './busy-indicator';

type DressForm={dress_code_title:string;dress_code_instructions:string;dress_code_image:string};
const empty:DressForm={dress_code_title:'Dress Code',dress_code_instructions:'',dress_code_image:''};
export function DressCodeAdmin(){
 const [form,setForm]=useState<DressForm>(empty);
 const [busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[notice,setNotice]=useState('');
 useEffect(()=>{void api<{data:Array<Record<string,string|null>>}>('/api/admin/details').then(r=>{
  const d=r.data?.[0];if(d)setForm({dress_code_title:d.dress_code_title||'Dress Code',dress_code_instructions:d.dress_code_instructions||'',dress_code_image:d.dress_code_image||''});
 }).catch(e=>setNotice(String(e))).finally(()=>setLoading(false))},[]);
 async function save(e:React.FormEvent){e.preventDefault();setBusy(true);setNotice('');try{
  await api('/api/admin/details','PATCH',{dress_code_title:form.dress_code_title,dress_code_instructions:form.dress_code_instructions});
  setNotice('Dress Code title and instructions saved.');
 }catch(e){setNotice(String(e))}finally{setBusy(false)}}
 async function upload(e:React.ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];if(!file)return;
  setBusy(true);setNotice('');try{
   const image=await uploadWeddingImage(file,'dress');
   const result=await api<{ok:boolean;warning?:string}>('/api/admin/media','POST',{target:'dress',action:'replace',image});
   setForm(v=>({...v,dress_code_image:image.secure_url}));setNotice(result.warning||'New Dress Code image saved. Previous image replaced.');
  }catch(err){setNotice(`Upload/replace failed: ${String(err)}`)}finally{setBusy(false);e.target.value=''}
 }
 async function remove(){if(!confirm('Remove the current Dress Code image? The text will remain.'))return;
  setBusy(true);setNotice('');try{
   const result=await api<{ok:boolean;warning?:string}>('/api/admin/media','POST',{target:'dress',action:'remove'});
   setForm(v=>({...v,dress_code_image:''}));setNotice(result.warning||'Dress Code image removed. Text remains editable.');
  }catch(err){setNotice(String(err))}finally{setBusy(false)}
 }
 return <section className="admin-panel"><h2>Dress Code — Images & Text</h2>
 <p>Edit the guest-facing title, attire details, and reminders. Upload a new poster to replace the existing image, or remove it entirely.</p>
 {loading?<BusyIndicator label="Loading Dress Code…"/>:<form className="form-grid" onSubmit={save} aria-busy={busy}>
  <label className="form-wide">Dress Code Heading<input required value={form.dress_code_title} disabled={busy} onChange={e=>setForm(v=>({...v,dress_code_title:e.target.value}))}/></label>
  <label className="form-wide">Suggested Attire, Colors & Reminders<textarea rows={6} value={form.dress_code_instructions} disabled={busy} placeholder="Example: Formal attire, preferred colors, footwear reminders…" onChange={e=>setForm(v=>({...v,dress_code_instructions:e.target.value}))}/></label>
  <div className="form-wide"><button className="primary-button" disabled={busy} type="submit">{busy?<BusyIndicator label="Saving…"/>:'Save Dress Code Text'}</button></div>
  <div className="form-wide media-editor"><h3>Dress Code Picture</h3>
   {form.dress_code_image?<div className="upload-preview-frame"><img src={form.dress_code_image} alt="Current Dress Code image"/></div>:<p className="empty-state">No Dress Code picture uploaded.</p>}
   <label className="upload-target image-upload-field">{form.dress_code_image?'Replace Dress Code Picture':'Upload Dress Code Picture'}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={e=>void upload(e)}/></label>
   {form.dress_code_image&&<button type="button" className="secondary-action danger-outline" disabled={busy} onClick={()=>void remove()}>Remove Picture</button>}
   {busy&&<BusyIndicator label="Saving picture to Cloudinary and Supabase…"/>}
  </div>
 </form>}
 {notice&&<p role="status" aria-live="polite" className="admin-notice">{notice}</p>}</section>;
}
