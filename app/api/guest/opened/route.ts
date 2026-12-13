import { NextRequest, NextResponse } from 'next/server';
import { isConfigured } from '@/lib/config';
import { getGuest } from '@/lib/security';
import { serviceDb } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) return NextResponse.json({error:'Forbidden'}, {status:403});
  if (!isConfigured()) return NextResponse.json({error:'Backend not configured'}, {status:503});
  const guest = await getGuest();
  if (!guest) return NextResponse.json({error:'Your session has expired. Enter your PIN again.'}, {status:401});
  if (guest.invitationOpenedAt) return NextResponse.json({ok:true}, {headers:{'Cache-Control':'no-store'}});
  const db = serviceDb();
  const {error} = await db.from('guests')
    .update({invitation_opened_at: new Date().toISOString()})
    .eq('id', guest.id)
    .is('invitation_opened_at', null);
  if (error) return NextResponse.json({error:'Could not confirm invitation opening.'}, {status:500});
  return NextResponse.json({ok:true}, {headers:{'Cache-Control':'no-store'}});
}
