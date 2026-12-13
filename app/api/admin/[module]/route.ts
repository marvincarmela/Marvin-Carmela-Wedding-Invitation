import { NextRequest,NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { requireAdmin, encryptPin, decryptPin, generatePin, pinHash } from '@/lib/security';
import {serviceDb} from '@/lib/supabase';import {isConfigured} from '@/lib/config';
export const dynamic='force-dynamic';
type Params={params:Promise<{module:string}>};
const modules=['guests','program','venues','details','photos'];
async function authenticate(){return isConfigured()?requireAdmin():null}
function responseError(err:string,status=400){return NextResponse.json({error:err},{status})}
function safeText(v:unknown,max=500){return typeof v==='string'?v.trim().slice(0,max):null}
function isValidHttps(url:string|null){return !url||/^https:\/\//.test(url)}
async function audit(adminId:string,action:string,id:string='') {await serviceDb().from('audit_logs').insert({admin_id:adminId,action,resource_id:id});}
export async function GET(req:NextRequest,{params}:Params){const {module}=await params;const admin=await authenticate();if(!admin)return responseError('Unauthorized',401);if(!modules.includes(module))return responseError('Not found',404);const db=serviceDb();
 if(module==='guests'){const reveal=req.nextUrl.searchParams.get('reveal');if(reveal){const {data,error}=await db.from('guest_credentials').select('pin_encrypted').eq('guest_id',reveal).maybeSingle();if(error||!data)return responseError('Not found',404);await audit(admin.id,'reveal_guest_pin',reveal);return NextResponse.json({pin:decryptPin(data.pin_encrypted)},{headers:{'Cache-Control':'no-store'}})} const {data,error}=await db.from('guests').select('id,name,is_active,created_at').order('created_at',{ascending:false});return error?responseError('Database error',500):NextResponse.json({data});}
 const table=module==='details'?'wedding_details':module==='program'?'program_events':module;
 const q=db.from(table).select('*');const {data,error}=await (module==='details'?q.eq('id',1):module==='venues'?q.order('kind'):q.order('created_at',{ascending:false}));return error?responseError('Database error',500):NextResponse.json({data});
}
export async function POST(req:NextRequest,{params}:Params){const {module}=await params;const admin=await authenticate();if(!admin)return responseError('Unauthorized',401);let body:Record<string,unknown>;try{body=await req.json()}catch{return responseError('Invalid JSON')};const db=serviceDb();
 if(module==='guests'){
  const action=safeText(body.action,30);
  if(action==='revoke'||action==='regenerate'){
   const id=safeText(body.id,80);if(!id)return responseError('Guest required');
   if(action==='revoke'){await db.from('guest_sessions').delete().eq('guest_id',id);await audit(admin.id,'revoke_sessions',id);return NextResponse.json({ok:true});}
   for (let i = 0; i < 8; i++) {
    const pin = generatePin();
    const { data: changed, error } = await db.from('guest_credentials')
      .update({
        pin_digest: pinHash(pin),
        pin_encrypted: encryptPin(pin),
        updated_at: new Date().toISOString(),
      })
      .eq('guest_id', id)
      .select('guest_id')
      .maybeSingle();

    // Only a unique-PIN collision (23505) should trigger another attempt.
    if (error) {
      if (error.code === '23505') continue;
      return responseError('Could not regenerate PIN', 500);
    }
    if (!changed) return responseError('PIN credential not found', 404);

    await db.from('guest_sessions').delete().eq('guest_id', id);
    await audit(admin.id, 'regenerate_guest_pin', id);
    return NextResponse.json({ ok: true, pin }, { headers: { 'Cache-Control': 'no-store' } });
   }
   return responseError('Could not allocate PIN', 500);
  }
  const name=safeText(body.name,120);if(!name||name.length<2)return responseError('Guest name must have at least two characters');
  const {data:guest,error}=await db.from('guests').insert({name}).select('id').single();if(error||!guest)return responseError('Unable to create guest',500);
  for(let i=0;i<8;i++){const pin=generatePin();const {error:pinError}=await db.from('guest_credentials').insert({guest_id:guest.id,pin_digest:pinHash(pin),pin_encrypted:encryptPin(pin)});if(!pinError){await audit(admin.id,'create_guest',guest.id);return NextResponse.json({id:guest.id,pin},{headers:{'Cache-Control':'no-store'}});}if(pinError.code!=='23505')break;}
  await db.from('guests').delete().eq('id',guest.id);return responseError('Unable to create PIN',500);
 }
 if(module==='program'){const title=safeText(body.title,160);if(!title)return responseError('Event title required');const {data,error}=await db.from('program_events').insert({title,description:safeText(body.description,2000),start_time:safeText(body.start_time,50),end_time:safeText(body.end_time,50),sort_order:Number(body.sort_order)||0,is_published:body.is_published===true}).select('id').single();if(error)return responseError('Could not create event',500);await audit(admin.id,'create_program_event',data.id);return NextResponse.json({data});}
 if(module==='photos'){const public_id=safeText(body.public_id,250),secure_url=safeText(body.secure_url,1500);if(!public_id||!secure_url||!/^https:\/\//.test(secure_url))return responseError('Valid Cloudinary photo required');const cloud=process.env.CLOUDINARY_CLOUD_NAME;if(!cloud||!secure_url.startsWith(`https://res.cloudinary.com/${cloud}/`))return responseError('Invalid photo host');if(!public_id.startsWith('marvin-carmela/'))return responseError('Invalid image folder');const {data,error}=await db.from('photos').insert({public_id,secure_url,title:safeText(body.title,160),album_name:safeText(body.album_name,100),is_published:false}).select('id').single();if(error)return responseError('Unable to add photo',500);await audit(admin.id,'upload_photo',data.id);return NextResponse.json({data});}
 return responseError('Not found',404);
}
export async function PATCH(req:NextRequest,{params}:Params){const {module}=await params;const admin=await authenticate();if(!admin)return responseError('Unauthorized',401);let body:Record<string,unknown>;try{body=await req.json()}catch{return responseError('Invalid JSON')};const db=serviceDb();const id=safeText(body.id,80);
 if(module==='details'){
  const fields=['couple_names','wedding_date','ceremony_time','reception_time','invitation_message','dress_code_title','dress_code_instructions','reminders'];const updates:Record<string,unknown>={updated_at:new Date().toISOString()};for(const field of fields)if(field in body){const value=body[field];updates[field]=value===null||value===''?null:safeText(value,field.includes('message')||field==='reminders'?2000:500);}if('couple_names'in updates&&!updates.couple_names)return responseError('Couple names required');if('wedding_date'in updates&&updates.wedding_date&&!/^\d{4}-\d{2}-\d{2}$/.test(String(updates.wedding_date)))return responseError('Invalid date');const {error}=await db.from('wedding_details').update(updates).eq('id',1);if(error)return responseError('Unable to update details',500);await audit(admin.id,'edit_wedding_details');return NextResponse.json({ok:true});
 }
 if(!id&&module!=='venues')return responseError('ID required');
 if(module==='guests'){const updates:Record<string,unknown>={};if('name'in body){const name=safeText(body.name,120);if(!name||name.length<2)return responseError('Name too short');updates.name=name;}if('is_active'in body)updates.is_active=body.is_active===true;if(!Object.keys(updates).length)return responseError('Nothing to update');const {error}=await db.from('guests').update(updates).eq('id',id);if(error)return responseError('Unable to update',500);if(updates.is_active===false)await db.from('guest_sessions').delete().eq('guest_id',id);await audit(admin.id,'edit_guest',id||'');return NextResponse.json({ok:true});}
 if(module==='program'){const updates:Record<string,unknown>={};for(const f of ['title','description','start_time','end_time'])if(f in body)updates[f]=safeText(body[f],f==='description'?2000:160);if('sort_order'in body)updates.sort_order=Number(body.sort_order)||0;if('is_published'in body)updates.is_published=body.is_published===true;if('title'in updates&&!updates.title)return responseError('Title required');const {error}=await db.from('program_events').update(updates).eq('id',id);if(error)return responseError('Unable to edit event',500);await audit(admin.id,'edit_program_event',id||'');return NextResponse.json({ok:true});}
 if(module==='venues'){const kind=safeText(body.kind,20);if(!['ceremony','reception'].includes(kind||''))return responseError('Invalid venue type');const updates:Record<string,unknown>={updated_at:new Date().toISOString()};for(const f of ['name','address','event_time','description','map_url'])if(f in body)updates[f]=safeText(body[f],f==='description'?2000:1000);for(const f of ['map_url'])if(updates[f]&&!isValidHttps(String(updates[f])))return responseError('URLs must use HTTPS');const {error}=await db.from('venues').update(updates).eq('kind',kind);if(error)return responseError('Unable to save venue',500);await audit(admin.id,'edit_venue',kind||'');return NextResponse.json({ok:true});}
 if(module==='photos'){const updates:Record<string,unknown>={};for(const f of ['title','album_name'])if(f in body)updates[f]=safeText(body[f],150);if('is_published'in body)updates.is_published=body.is_published===true;if('sort_order'in body)updates.sort_order=Number(body.sort_order)||0;const {error}=await db.from('photos').update(updates).eq('id',id);if(error)return responseError('Unable to update photo',500);await audit(admin.id,'edit_photo',id||'');return NextResponse.json({ok:true});}
 return responseError('Not found',404);
}
export async function DELETE(req:NextRequest,{params}:Params){
 const {module}=await params;const admin=await authenticate();if(!admin)return responseError('Unauthorized',401);
 const id=req.nextUrl.searchParams.get('id');if(!id)return responseError('ID required');
 const table=module==='guests'?'guests':module==='program'?'program_events':module==='photos'?'photos':null;
 if(!table)return responseError('Not found',404);
 const db=serviceDb();
 if(module==='photos'){
  const {data:photo}=await db.from('photos').select('public_id').eq('id',id).maybeSingle();
  if(!photo)return responseError('Photo not found',404);
  const cloud=process.env.CLOUDINARY_CLOUD_NAME,key=process.env.CLOUDINARY_API_KEY,secret=process.env.CLOUDINARY_API_SECRET;
  if(!cloud||!key||!secret)return responseError('Cloudinary not configured',503);
  const timestamp=Math.floor(Date.now()/1000);
  const signature=createHash('sha1').update(`invalidate=true&public_id=${photo.public_id}&timestamp=${timestamp}${secret}`).digest('hex');
  const body=new URLSearchParams({public_id:photo.public_id,invalidate:'true',timestamp:String(timestamp),api_key:key,signature});
  try{
   const result=await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/destroy`,{method:'POST',body});
   const json=await result.json();
   if(!result.ok||!['ok','not found'].includes(json.result))return responseError('Cloudinary deletion failed; database left unchanged.',502);
  }catch{return responseError('Cloudinary unavailable; database left unchanged.',502);}
 }
 const {error}=await db.from(table).delete().eq('id',id);
 if(error)return responseError('Delete failed',500);
 await audit(admin.id,`delete_${module}`,id);
 return NextResponse.json({ok:true});
}
