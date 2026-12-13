import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { isConfigured } from '@/lib/config';
import { getGuest } from '@/lib/security';

// Every visit to the public URL checks the server session before showing animation.
export const dynamic = 'force-dynamic';
export default async function Splash() {
  const cookieStore = await cookies();
  if (isConfigured()) {
    const guest = await getGuest();
    if (guest) redirect('/home');
  }
  // UI hint only — never used for authentication. An expired guest sees PIN, not the envelope.
  if (cookieStore.get('mc_invitation_seen')?.value === '1') redirect('/pin');
  return <main className="opening-stage" aria-label="Wedding welcome screen">
    <div className="opening-art splash-art" role="group" aria-label="Welcome to Marvin and Carmela's wedding">
      <div className="splash-center-mask"/><div className="splash-live"><div className="splash-rings">♡</div>
        <div className="eyebrow white">THE WEDDING OF</div>
        <h1 className="script"><span className="cn-name">Marvin</span><br/><span className="cn-amp">&amp;</span><br/><span className="cn-name">Carmela</span></h1><div className="splash-flourish">─ ❦ ─</div>
      </div>
      <div className="petal petal-a"/><div className="petal petal-b"/><div className="petal petal-c"/>
      <Link className="opening-cta" href="/envelope">Begin Invitation <span>→</span></Link>
    </div>
  </main>;
}
