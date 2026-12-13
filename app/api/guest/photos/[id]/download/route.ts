import {NextRequest,NextResponse} from 'next/server';
import {getGuest} from '@/lib/security';
import {isConfigured} from '@/lib/config';
import {serviceDb} from '@/lib/supabase';

export const dynamic='force-dynamic';
export async function GET(_req:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!isConfigured())return NextResponse.json({error:'Unavailable'},{status:503});
 if(!await getGuest())return NextResponse.json({error:'Unauthorized'},{status:401});
 const {id}=await params;
 if(!/^[0-9a-f-]{36}$/i.test(id))return NextResponse.json({error:'Not found'},{status:404});
 const {data:photo,error}=await serviceDb().from('photos')
  .select('secure_url,public_id').eq('id',id).eq('is_published',true).maybeSingle();
 if(error||!photo)return NextResponse.json({error:'Photo not found'},{status:404});
 const cloud=process.env.CLOUDINARY_CLOUD_NAME;
 if(!cloud||!photo.public_id?.startsWith('marvin-carmela/gallery/'))
  return NextResponse.json({error:'Photo unavailable'},{status:404});
 let imageUrl:URL;
 try{imageUrl=new URL(photo.secure_url)}catch{return NextResponse.json({error:'Invalid photo URL'},{status:502})}
 if(imageUrl.protocol!=='https:'||imageUrl.hostname!=='res.cloudinary.com'||
  !imageUrl.pathname.startsWith('/'+cloud+'/image/upload/')||
  !imageUrl.pathname.includes('/marvin-carmela/gallery/'))
  return NextResponse.json({error:'Invalid photo source'},{status:502});
 try{
  const upstream=await fetch(imageUrl.toString(),{cache:'no-store',redirect:'error'});
  if(!upstream.ok||!upstream.body)return NextResponse.json({error:'Photo unavailable'},{status:502});
  const type=(upstream.headers.get('content-type')||'').split(';')[0].toLowerCase();
  const extensions:Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'};
  if(!(type in extensions))return NextResponse.json({error:'Unsupported photo format'},{status:502});
  return new NextResponse(upstream.body,{headers:{
   'Content-Type':type,
   'Content-Disposition':`attachment; filename="wedding-photo-${id}.${extensions[type]}"`,
   'Cache-Control':'private, no-store',
   'X-Content-Type-Options':'nosniff'
  }});
 }catch{return NextResponse.json({error:'Could not download photo'},{status:502})}
}
