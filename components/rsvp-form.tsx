'use client';
import { useState } from 'react';
import { motion } from 'motion/react';

export function RsvpForm({ guestName, initial }: { guestName: string; initial: { attending: boolean; message: string | null } | null }) {
  const [attending, setAttending] = useState<boolean | null>(initial ? initial.attending : null);
  const [message, setMessage] = useState(initial?.message ?? '');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(initial ? 'Your response is saved. You can change it anytime.' : '');
  const [bad, setBad] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (attending === null) { setBad(true); setNote('Please choose Yes or No.'); return; }
    setBusy(true); setNote(''); setBad(false);
    try {
      const res = await fetch('/api/guest/rsvp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ attending, message }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Could not save your response.');
      setNote(attending ? 'Salamat! We can’t wait to celebrate with you. ♡' : 'Salamat for letting us know. You will be missed. ♡');
    } catch (err) { setBad(true); setNote(err instanceof Error ? err.message : 'Could not save your response.'); }
    finally { setBusy(false); }
  }

  return <form className="rsvp-form" onSubmit={submit} aria-busy={busy}>
    <label className="rsvp-field">Full name<input value={guestName} readOnly aria-readonly="true" /></label>
    <fieldset className="rsvp-choice"><legend>Will you attend?</legend>
      <label className={attending === true ? 'on' : ''}><input type="radio" name="attending" checked={attending === true} onChange={() => setAttending(true)} /> Yes, I’ll be there</label>
      <label className={attending === false ? 'on' : ''}><input type="radio" name="attending" checked={attending === false} onChange={() => setAttending(false)} /> I won’t be able to attend</label>
    </fieldset>
    <label className="rsvp-field">Message for the couple (optional)<textarea rows={3} maxLength={1000} value={message} placeholder="Write us a few words…" onChange={e => setMessage(e.target.value)} /></label>
    <motion.button className="rsvp-send" disabled={busy} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }}>{busy ? 'Sending…' : 'Send response'}</motion.button>
    {note && <p role="status" className={bad ? 'rsvp-note bad' : 'rsvp-note'}>{note}</p>}
  </form>;
}
