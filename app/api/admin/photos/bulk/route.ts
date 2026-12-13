import {NextRequest,NextResponse} from 'next/server';
import {requireAdmin} from '@/lib/security';
import {isConfigured} from '@/lib/config';
import {serviceDb} from '@/lib/supabase';
import {destroyWeddingMedia} from '@/lib/cloudinary-admin';

export const dynamic='force-dynamic';
const fail=(error:string,status=400)=>NextResponse.json({error},{status,headers:{'Cache-Control':'no-store'}});
/** Album-scoped bulk actions: never touch other albums or program images. */
export async function POST(req:NextRequest){
 if(!isConfigured())return fail('Database not configured',503);
 const admin=await requireAdmin();
 if(!admin)return fail('Unauthorized',401);
 const body=await req.json().catch(()=>null);
 const album=typeof body?.album_name==='string'?body.album_name.trim():'';
 if(!album||album.length>150)return fail('Choose a valid album name');
 if(body.action!=='publish'&&body.action!=='delete')return fail('Invalid bulk action');
 const db=serviceDb();
 if(body.action==='publish'){
  const {count,error}=await db.from('photos').update({is_published:true},{count:'exact'})
   .eq('album_name',album).eq('is_published',false);
  if(error)return fail('Could not publish album',500);
  await db.from('audit_logs').insert({admin_id:admin.id,action:'publish_album_photos',resource_id:album.slice(0,100)});
  return NextResponse.json({published:count||0},{headers:{'Cache-Control':'no-store'}});
 }
 // Bound each request so Vercel cannot time out while deleting a large album.
 // Client repeats until remaining=0. Cloudinary is deleted before DB rows.
 const {data,error}=await db.from('photos').select('id,public_id')
  .eq('album_name',album).order('created_at',{ascending:true}).limit(10);
 if(error)return fail('Could not read photos',500);
 if(!data?.length)return NextResponse.json({deleted:0,remaining:0},{headers:{'Cache-Control':'no-store'}});
 const removed:string[]=[];
 for(const photo of data){
  const result=await destroyWeddingMedia(photo.public_id,'gallery');
  if(!result.ok)break;
  removed.push(photo.id);
 }
 if(removed.length){
  const {error:dbError}=await db.from('photos').delete().in('id',removed);
  if(dbError)return fail('Media deleted but database cleanup failed; retry safely.',502);
 }
 const {count,error:countError}=await db.from('photos').select('id',{count:'exact',head:true}).eq('album_name',album);
 if(countError)return fail('Could not verify remaining photos',500);
 await db.from('audit_logs').insert({admin_id:admin.id,action:'delete_album_photos_batch',resource_id:album.slice(0,100)});
 return NextResponse.json({deleted:removed.length,remaining:count||0},{headers:{'Cache-Control':'no-store'}});
}
