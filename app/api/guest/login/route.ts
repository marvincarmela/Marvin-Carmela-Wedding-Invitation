import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { isConfigured } from '@/lib/config';
import { createGuestSession, pinHash, rateLimitKey } from '@/lib/security';
import { serviceDb } from '@/lib/supabase';
export const dynamic='force-dynamic';
export async function POST(req:NextRequest){
 if(!isConfigured())return NextResponse.json({error:'The invitation system is not yet configured.'},{status:503});
 try {
  const input=await req.json();const pin=String(input?.pin??'');
  if(!/^\d{8}$/.test(pin))return NextResponse.json({error:'Enter a valid 8-digit PIN.'},{status:400});
  const db=serviceDb();const fingerprint=await rateLimitKey();
  const {data:allowed,error:rateError}=await db.rpc('consume_pin_attempt',{fingerprint});
  if(rateError||allowed!==true)return NextResponse.json({error:'Too many attempts. Try again after 15 minutes.'},{status:429});
  const {data:credential}=await db.from('guest_credentials').select('guest_id').eq('pin_digest',pinHash(pin)).maybeSingle();
  if(!credential)return NextResponse.json({error:'Invalid or inactive invitation PIN.'},{status:401});
  const {data:guest}=await db.from('guests').select('id,is_active,invitation_opened_at').eq('id',credential.guest_id).maybeSingle();
  if(!guest?.is_active)return NextResponse.json({error:'Invalid or inactive invitation PIN.'},{status:401});
  await createGuestSession(guest.id);
  // Non-authentication cookie remembers only that this browser has previously entered a PIN.
  // The guest-session cookie remains the sole access authority and expires absolutely after 24h.
  (await cookies()).set('mc_invitation_seen','1', {httpOnly:true, secure:process.env.NODE_ENV==='production', sameSite:'lax', path:'/', maxAge:365*24*60*60});
  return NextResponse.json({ok:true,firstOpening:guest.invitation_opened_at===null},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Could not verify invitation. Try again.'},{status:500});}
}
