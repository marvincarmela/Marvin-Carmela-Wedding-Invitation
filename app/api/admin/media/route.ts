import {NextRequest,NextResponse} from 'next/server';
import {requireAdmin} from '@/lib/security';
import {isConfigured} from '@/lib/config';
import {serviceDb} from '@/lib/supabase';
import {destroyWeddingMedia,legacyPublicId,validWeddingMedia,type WeddingMediaTarget} from '@/lib/cloudinary-admin';

export const dynamic='force-dynamic';
const error=(message:string,status=400)=>NextResponse.json({error:message},{status});
const targets:WeddingMediaTarget[]=['dress','ceremony','reception','gallery','program'];

/** Change or remove an existing photo while preserving editable text and publication settings. */
export async function POST(req:NextRequest){
 if(!isConfigured())return error('Supabase is not configured.',503);
 const admin=await requireAdmin();
 if(!admin)return error('Unauthorized',401);
 const body=await req.json().catch(()=>null);
 const target=body?.target as WeddingMediaTarget;
 const action=body?.action;
 const id=body?.id;
 if(!targets.includes(target)||!['replace','remove'].includes(action))return error('Invalid media action.');
 if(['gallery','program'].includes(target)&&!(typeof id==='string'&&/^[0-9a-f-]{36}$/i.test(id)))return error('Image record ID required.');
 if(action==='replace'&&!validWeddingMedia(target,body?.image))return error('Invalid Cloudinary image for this section.');

 const db=serviceDb();
 let table:'wedding_details'|'venues'|'photos'|'program_images';
 let imageColumn:string,publicIdColumn:string;
 if(target==='dress'){
  table='wedding_details';imageColumn='dress_code_image';publicIdColumn='dress_code_image_public_id';
 }else if(target==='ceremony'||target==='reception'){
  table='venues';imageColumn='image_url';publicIdColumn='image_public_id';
 }else{
  table=target==='gallery'?'photos':'program_images';imageColumn='secure_url';publicIdColumn='public_id';
 }
 // A gallery/program record is removed using its existing Delete action rather than media removal.
 if(action==='remove'&&(target==='gallery'||target==='program'))return error('Use Delete for individual gallery and program images.');
 const selector=target==='dress'?{field:'id',value:1}:target==='ceremony'||target==='reception'?{field:'kind',value:target}:{field:'id',value:id};
 const {data:current,error:readError}=await db.from(table).select(`${imageColumn},${publicIdColumn}`).eq(selector.field,selector.value).maybeSingle();
 if(readError)return error('Unable to read media. Run SQL migration 004_media_editing.sql.',500);
 if(!current)return error('Item not found.',404);
 const previous=current as unknown as Record<string,string|null>;
 const oldId=previous[publicIdColumn]||legacyPublicId(previous[imageColumn],target);
 const image=action==='replace'?body.image as {public_id:string;secure_url:string}:null;
 const newUrl=image?.secure_url||null;
 const newId=image?.public_id||null;
 const updates:Record<string,string|null>={[imageColumn]:newUrl,[publicIdColumn]:newId};
 if(target==='dress'||target==='ceremony'||target==='reception')updates.updated_at=new Date().toISOString();
 const {error:updateError}=await db.from(table).update(updates).eq(selector.field,selector.value);
 if(updateError){
  if(newId)await destroyWeddingMedia(newId,target); // best-effort cleanup of newly uploaded orphan
  return error('Unable to save image changes. Check the media migration.',500);
 }
 const result=oldId&&oldId!==newId?await destroyWeddingMedia(oldId,target):null;
 const warning=result&&!result.ok?`${result.error} New image settings were saved, but old media may still exist in Cloudinary.`:
  previous[imageColumn]&&!oldId?'Previous image was detached, but its old Cloudinary public ID could not be recovered. Please delete that file manually in Cloudinary.':null;
 await db.from('audit_logs').insert({admin_id:admin.id,action:`${target}_image_${action}`,resource_id:String(selector.value)});
 return NextResponse.json({ok:true,warning},{headers:{'Cache-Control':'no-store'}});
}
