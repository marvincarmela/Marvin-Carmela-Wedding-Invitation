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
  const tooMany=(seconds:number)=>NextResponse.json({error:`Too many wrong tries. Try again in ${seconds} seconds.`,retryAfter:seconds},{status:429,headers:{'Retry-After':String(seconds),'Cache-Control':'no-store'}});
  // Already locked? (5 wrong PINs lock this address for 10 seconds; the correct PIN is not accepted during the lock.)
  const lockCheck=await db.rpc('pin_lock_seconds',{fingerprint});
  if(lockCheck.error)return NextResponse.json({error:'Could not verify invitation. Try again.'},{status:503});
  const lockedFor=Number(lockCheck.data)||0;
  if(lockedFor>0)return tooMany(lockedFor);
  // Only a WRONG pin counts as an attempt; a correct PIN never uses up a try.
  const wrongPin=async()=>{
   const failed=await db.rpc('pin_record_failure',{fingerprint});
   const wait=Number(failed.data)||0;
   if(wait>0)return tooMany(wait);
   return NextResponse.json({error:'Invalid or inactive invitation PIN.'},{status:401});
  };
  const {data:credential}=await db.from('guest_credentials').select('guest_id').eq('pin_digest',pinHash(pin)).maybeSingle();
  if(!credential)return wrongPin();
  const {data:guest}=await db.from('guests').select('id,is_active,invitation_opened_at').eq('id',credential.guest_id).maybeSingle();
  if(!guest?.is_active)return wrongPin();
  await createGuestSession(guest.id);
  // Non-authentication cookie remembers only that this browser has previously entered a PIN.
  // The guest-session cookie remains the sole access authority and expires absolutely after 24h.
  (await cookies()).set('mc_invitation_seen','1', {httpOnly:true, secure:process.env.NODE_ENV==='production', sameSite:'lax', path:'/', maxAge:365*24*60*60});
  return NextResponse.json({ok:true,firstOpening:guest.invitation_opened_at===null},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Could not verify invitation. Try again.'},{status:500});}
}
