import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { PinForm } from '@/components/pin-form';
import { isConfigured } from '@/lib/config';
import { getGuest } from '@/lib/security';

export const dynamic = 'force-dynamic';
export default async function PinPage() {
  if (isConfigured()) { const guest = await getGuest(); if (guest) redirect('/home'); }
  const returned = (await cookies()).get('mc_invitation_seen')?.value === '1';
  return <main className="entry-page">
    {!returned && <Link className="entry-back" href="/envelope">← Back</Link>}
    <div className="entry-card"><PinForm configured={isConfigured()} /></div>
  </main>;
}
