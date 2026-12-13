import { NextRequest, NextResponse } from 'next/server';
import { isConfigured } from '@/lib/config';
import { getGuest } from '@/lib/security';
import { serviceDb } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
// A signed-in guest saves (or changes) their own RSVP. The guest id always comes from the session, never from the request.
export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  if (!isConfigured()) return NextResponse.json({ error: 'Backend not configured' }, { status: 503 });
  const guest = await getGuest();
  if (!guest) return NextResponse.json({ error: 'Your session has expired. Enter your PIN again.' }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }); }
  if (typeof body.attending !== 'boolean') return NextResponse.json({ error: 'Please choose Yes or No.' }, { status: 400 });
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1000) : '';
  const { error } = await serviceDb().from('rsvps').upsert(
    { guest_id: guest.id, attending: body.attending, message: message || null, updated_at: new Date().toISOString() },
    { onConflict: 'guest_id' });
  if (error) return NextResponse.json({ error: 'Could not save your response. Please try again.' }, { status: 500 });
  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}
