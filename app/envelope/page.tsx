import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { isConfigured } from '@/lib/config';
import { getGuest } from '@/lib/security';
import { LockedEnvelope } from '@/components/locked-envelope';
import './envelope.css';

export const dynamic = 'force-dynamic';
export default async function EnvelopePage() {
  const cookieStore = await cookies();
  if (isConfigured()) { const guest = await getGuest(); if (guest) redirect('/home'); }
  // Return visitors do not replay the opening ceremony, even if session expired.
  if (cookieStore.get('mc_invitation_seen')?.value === '1') redirect('/pin');
  return <LockedEnvelope configured={isConfigured()}/>;
}
