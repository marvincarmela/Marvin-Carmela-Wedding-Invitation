import {NextResponse} from 'next/server';
import {isConfigured} from '@/lib/config';
import {getGuest} from '@/lib/security';
import {serviceDb} from '@/lib/supabase';

export const dynamic='force-dynamic';
export async function GET(){
 if(!isConfigured())return NextResponse.json({error:'Not configured'},{status:503,headers:{'Cache-Control':'no-store'}});
 const guest=await getGuest();
 if(!guest)return NextResponse.json({error:'Unauthorized'},{status:401,headers:{'Cache-Control':'no-store'}});
 const {data,error}=await serviceDb().from('wedding_content_revision').select('revision').eq('id',1).maybeSingle();
 if(error||!data)return NextResponse.json({error:'Live-content migration required'},{status:503,headers:{'Cache-Control':'no-store'}});
 return NextResponse.json({revision:data.revision},{headers:{'Cache-Control':'no-store'}});
}
