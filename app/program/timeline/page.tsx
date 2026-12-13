import {GuestShell} from '@/components/guest-shell';
import {guestOnly} from '@/lib/page-auth';
import {getProgramEvents,getProgramImages} from '@/lib/data';

export default async function Timeline(){await guestOnly();const [images,events]=await Promise.all([getProgramImages(),getProgramEvents()]);return <GuestShell title="Wedding Program" poster>
 {images.length>0?<div className="program-image-scroll" aria-label="Wedding program images">
   {images.map((image,index)=><figure className="program-page-image" key={image.id}><img src={image.secure_url} alt={image.title||`Wedding program page ${index+1}`} loading={index<2?'eager':'lazy'}/>{image.title&&<figcaption>{image.title}</figcaption>}</figure>)}
  </div>:events.length>0?<div className="timeline">{events.map((e,i)=><article className="timeline-item" key={e.id}><div className="timeline-marker">{String(i+1).padStart(2,'0')}</div><div className="timeline-card"><time>{e.start_time||'Time to be announced'}{e.end_time&&` – ${e.end_time}`}</time><h2>{e.title}</h2><p>{e.description||''}</p></div></article>)}</div>:<div className="program-image-scroll"><figure className="program-page-image"><img src="/assets/program-poster.jpg" alt="Wedding program"/></figure></div>}
 </GuestShell>}
