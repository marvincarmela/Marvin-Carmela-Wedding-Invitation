import { CoupleNames } from './couple-names';
import { GalleryGrid } from './gallery-grid';
import { Reveal } from './reveal-on-scroll';
import { Countdown } from './countdown';
import { AddToCalendar } from './add-to-calendar';
import { RsvpForm } from './rsvp-form';
import { CalendarDays, Clock3, MapPin } from './icons';
import { getRsvp, getProgramEvents, getProgramImages, getPublishedPhotos, getVenues, getWeddingDetails } from '@/lib/data';

type Details = Awaited<ReturnType<typeof getWeddingDetails>>;

function longDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' });
}

function Heading({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return <div className="section-heading">{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2 className="script">{title}</h2><span className="flourish">─ ❦ ─</span></div>;
}

export function HeroSection({ d }: { d: Details }) {
  return <section id="top" className="scroll-section home-welcome scroll-hero">
    <div className="petals" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ ['--i' as string]: i } as React.CSSProperties} />)}</div>
    <img className="home-ornament" src="/assets/design/rings-line.png" alt="" />
    <div className="eyebrow">SAVE THE DATE</div>
    <h1 className="script couple-heading"><CoupleNames text={d.couple_names} breakAfterAmp /></h1>
    <img className="home-divider" src="/assets/design/divider.svg" alt="" />
    <p className="hero-tagline script">We’re getting married!</p>
    {d.wedding_date && <p className="hero-date">{longDate(d.wedding_date).toUpperCase()}</p>}
    <a className="scroll-hint" href="#invitation" aria-label="Scroll to the invitation">Scroll <span aria-hidden="true">↓</span></a>
  </section>;
}

export function CountdownSection({ d }: { d: Details }) {
  if (!d.wedding_date) return null;
  return <Reveal id="countdown" className="scroll-countdown">
    <div className="eyebrow">COUNTDOWN</div>
    <h2 className="script countdown-title">To the big day</h2>
    <Countdown date={d.wedding_date} />
  </Reveal>;
}

export function InvitationSection({ d, guestName }: { d: Details; guestName: string }) {
  const weddingDate = d.wedding_date
    ? new Date(`${d.wedding_date}T00:00:00`).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })
    : 'Wedding date to be announced';
  return <Reveal id="invitation" className="scroll-invitation">
    <p className="invitation-eyebrow">YOU ARE CORDIALLY INVITED</p>
    <p className="invitation-guest script">Dear, {guestName},</p>
    <p className="invitation-message">{d.invitation_message}</p>
    <div className="invitation-details">
      <div className="invitation-detail-row"><CalendarDays size={25} /><i className="invitation-sep" aria-hidden="true" /><span>{weddingDate}</span></div>
      {d.ceremony_time && <div className="invitation-detail-row"><Clock3 size={25} /><i className="invitation-sep" aria-hidden="true" /><span>Ceremony: {d.ceremony_time}</span></div>}
    </div>
    <div className="invitation-ornamental-divider" aria-hidden="true"><span /><b>♥</b><span /></div>
    <p className="invitation-with-love">With love,</p>
    <p className="invitation-signoff script"><CoupleNames text={d.couple_names} /></p>
  </Reveal>;
}

export async function VenuesSection({ d }: { d: Details }) {
  const venues = await getVenues();
  return <Reveal id="venues" className="scroll-venues">
    <Heading eyebrow="WHERE WE CELEBRATE" title="Ceremony & Reception" />
    <div className="venue-stack">
      {(['ceremony', 'reception'] as const).map(kind => {
        const v = venues.find(x => x.kind === kind);
        return <article className="paper-card venue-detail" key={kind}>
          <div className="eyebrow">{kind === 'ceremony' ? 'WEDDING CEREMONY' : 'WEDDING RECEPTION'}</div>
          {v?.image_url && <img className="detail-image" src={v.image_url} alt={`${kind} venue`} loading="lazy" />}
          <h3>{v?.name || 'Venue to be announced'}</h3>
          <p><MapPin size={17} />{v?.address || 'Address to be announced'}</p>
          <p><Clock3 size={17} />{v?.event_time || 'Time to be confirmed'}</p>
          {v?.description && <p>{v.description}</p>}
          <div className="venue-actions">
            {v?.map_url && /^https:\/\//i.test(v.map_url) && <a target="_blank" rel="noopener noreferrer" className="primary-button" href={v.map_url}>Open in Maps ↗</a>}
            {kind === 'ceremony' && d.wedding_date && <AddToCalendar date={d.wedding_date} title={`Wedding of ${d.couple_names}`} location={[v?.name, v?.address].filter(Boolean).join(', ') || undefined} />}
          </div>
        </article>;
      })}
    </div>
  </Reveal>;
}

export async function ProgramSection() {
  const [images, events] = await Promise.all([getProgramImages(), getProgramEvents()]);
  return <Reveal id="program" className="scroll-program">
    {images.length === 0 && events.length > 0 && <Heading eyebrow="THE CELEBRATION" title="Wedding Program" />}
    {images.length > 0
      ? <div className="program-image-scroll" aria-label="Wedding program images">{images.map((image, i) => <figure className="program-page-image" key={image.id}><img src={image.secure_url} alt={image.title || `Wedding program page ${i + 1}`} loading="lazy" />{image.title && <figcaption>{image.title}</figcaption>}</figure>)}</div>
      : events.length > 0
        ? <div className="timeline">{events.map((e, i) => <article className="timeline-item" key={e.id}><div className="timeline-marker">{String(i + 1).padStart(2, '0')}</div><div className="timeline-card"><time>{e.start_time || 'Time to be announced'}{e.end_time && ` – ${e.end_time}`}</time><h3>{e.title}</h3><p>{e.description || ''}</p></div></article>)}</div>
        : <div className="program-image-scroll"><figure className="program-page-image"><img src="/assets/program-poster.jpg" alt="Wedding program" loading="lazy" /></figure></div>}
  </Reveal>;
}

export function DressCodeSection({ d }: { d: Details }) {
  const colors = (d.dress_code_colors || '').split(',').map(c => c.trim()).filter(c => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)).slice(0, 8);
  return <Reveal id="dress-code" className="scroll-dress">
    {d.dress_code_image && <Heading eyebrow="CELEBRATE IN STYLE" title="Dress Code" />}
    {d.dress_code_instructions && <p className="dress-note">{d.dress_code_instructions}</p>}
    {colors.length > 0 && <div className="dress-swatches" aria-label="Suggested colors">{colors.map(c => <i key={c} style={{ background: c }} title={c} />)}</div>}
    <figure className="dress-poster"><img className="dress-image" src={d.dress_code_image || '/assets/dress-code-poster.jpg'} alt="Dress code poster" loading="lazy" /></figure>
  </Reveal>;
}

export function GiftsSection({ d }: { d: Details }) {
  return <Reveal id="gifts" className="scroll-gifts">
    <Heading eyebrow="WITH GRATITUDE" title="Gifts" />
    <p className="gift-note">{d.gift_note || 'Your presence is the most important thing to us. If you wish to give us a gift, you can do so in any way that suits you best.'}</p>
  </Reveal>;
}

export async function GallerySection() {
  const photos = await getPublishedPhotos();
  return <Reveal id="gallery" className="scroll-gallery">
    <Heading eyebrow="CAPTURED MEMORIES" title="Photo Gallery" />
    <GalleryGrid photos={photos} />
  </Reveal>;
}

export function RemindersSection({ d }: { d: Details }) {
  return <Reveal id="reminders" className="scroll-reminders">
    <Heading title="Gentle Reminders" />
    <div className="paper-card"><p>{d.reminders || 'Any important reminders from the host will appear here.'}</p></div>
  </Reveal>;
}

export async function RsvpSection({ guest }: { guest: { id: string; name: string } }) {
  const initial = await getRsvp(guest.id);
  return <Reveal id="rsvp" className="scroll-rsvp">
    <Heading eyebrow="KINDLY REPLY" title="Confirm Your Attendance" />
    <p className="rsvp-lead">We hope you can celebrate with us.</p>
    <RsvpForm guestName={guest.name} initial={initial} />
  </Reveal>;
}

export function ClosingSection({ d }: { d: Details }) {
  return <footer className="scroll-closing">
    <p className="closing-names script"><CoupleNames text={d.couple_names} /></p>
    {d.wedding_date && <p className="closing-date">{longDate(d.wedding_date).toUpperCase()}</p>}
    <p className="closing-thanks">Thank you for being part of our story.</p>
  </footer>;
}
