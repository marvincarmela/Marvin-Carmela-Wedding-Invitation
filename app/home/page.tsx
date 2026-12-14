import { WeddingCountdown } from '@/components/wedding-countdown';
import { guestOnly } from '@/lib/page-auth';
import { MarkOpened } from '@/components/mark-opened';
import { PolaroidVideo } from '@/components/polaroid-video';
import { FloatingMenu } from '@/components/floating-menu';
import { GuestLiveSync } from '@/components/guest-live-sync';
import { Rise, Typed } from '@/components/type-on';
import { ScriptWipe } from '@/components/script-wipe';
import sizes from './flow-sizes.json';

export const dynamic = 'force-dynamic';

// The invitation is ONE continuous page that follows the Canva version, top to bottom:
// Welcome -> flower garland + names -> invitation details -> dress code -> the two moving photos + reception -> maroon entourage card
// -> gentle reminders -> counting down / see you there.
// Every position below is in "design pixels" of a 886-wide layout (1 unit = 1/886 of the phone width), so it scales on every phone.
// Text sizes are measured against the Canva video and stored in flow-sizes.json.

const FLOW_HEIGHT = 12330;
const u = (n: number) => `calc(${n} * var(--u))`;
// The Canva video has big empty stretches between the parts (they were filled by the soundtrack block / falling petals); here those stretches are
// shortened. Y() turns a position of the 886-wide Canva layout into the position used here (each cut = the empty space removed above that line).
// (the 8690 cut = the principal sponsors are now two columns side by side, so everything below moves up by 209)
// (CHURCH = extra room added under the invitation text for the church picture + the bigger venue text; REM = extra room for the bigger Gentle Reminders.
//  Every cut below those parts is reduced by it, so everything lower on the page moves down by the same amount.)
const CHURCH = 600;
const REM = 270;
const COUNT = 210; // room for the live countdown under "Counting Down the days"
const CUTS: [number, number][] = [[2700, 720], [4160, 1140 - CHURCH], [5800, 1560 - CHURCH], [8690, 1769 - CHURCH], [10500, 2169 - CHURCH - REM], [10810, 2169 - CHURCH - REM - COUNT], [11400, 2549 - CHURCH - REM - COUNT]];
const Y = (y: number) => y - (CUTS.filter(([at]) => y >= at).pop()?.[1] ?? 0);
const SZ = sizes as Record<string, number>;
// Tapping the church picture opens the shrine in Google Maps (a plain search link, so it never goes out of date)
const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Archdiocesan Shrine of the Immaculate Heart of Mary, 18 De Julio Street, Poblacion Ward III, Minglanilla, Cebu');

// Falling rose petals drawn over everything (pure CSS). The petals are the real ones from the Canva video (public/assets/flow/petal-*.webp).
// Each: [picture, left %, length in % of the page width, fall seconds, delay seconds, sideways drift (vw), start angle]
const petalPics: Record<string, [number, number]> = { a: [95, 130], b: [79, 108], c: [127, 66], d: [134, 79], e: [56, 80], f: [47, 67], g: [133, 79], h: [112, 67] };
const petalSpecs: [string, number, number, number, number, number, number][] = [
  ['a', 8, 11, 15, 0, 7, 20], ['c', 31, 11.5, 17, 6, -8, -30], ['d', 55, 12, 16, 11, 9, 10], ['g', 79, 10.5, 18, 3, -7, 40],
  ['b', 18, 7.5, 14, 9, -6, 60], ['h', 44, 7, 15, 13, 8, -20], ['e', 66, 7.5, 13, 5, -9, 25], ['b', 90, 7, 16, 1, 6, -50],
  ['f', 3, 4.5, 12, 8, 5, 10], ['e', 24, 5, 11, 14, -5, 70], ['c', 49, 5, 12, 2, 6, -10], ['f', 73, 4.5, 11, 10, -6, 35], ['h', 95, 5, 13, 16, -5, -35],
];
function PetalRain() {
  return <div className="petal-rain" aria-hidden="true">
    {petalSpecs.map(([pic, left, size, dur, delay, drift, rot], i) => {
      const [w, h] = petalPics[pic];
      // eslint-disable-next-line @next/next/no-img-element
      return <img key={i} src={`/assets/flow/petal-${pic}.webp`} alt="" draggable={false}
        style={{ left: `${left}%`, width: `${(size * w) / Math.max(w, h)}cqw`, animationDuration: `${dur}s`, animationDelay: `-${delay}s`, ['--drift' as string]: `${drift}vw`, ['--r0' as string]: `${rot}deg` } as React.CSSProperties} />;
    })}
  </div>;
}

// Script (handwriting) text, cut out of the Canva video as transparent pictures so it looks exactly the same, written out left to right when it scrolls into view.
const SCR: Record<string, { x: number; y: number; w: number; h: number; n: number; ms: number; delay?: number; label: string }> = {
  title: { x: 130.5, y: 184.0, w: 629.0, h: 61.0, n: 16, ms: 80, delay: 0, label: "Marvin & Carmela" },
  marvin: { x: 246.0, y: 1514.0, w: 393.0, h: 90.0, n: 6, ms: 130, delay: 0, label: "Marvin" },
  carmela: { x: 231.5, y: 1602.5, w: 419.0, h: 91.5, n: 7, ms: 120, delay: 700, label: "Carmela" },
  semi: { x: 162.0, y: 4728.0, w: 563.0, h: 61.0, n: 18, ms: 70, delay: 0, label: "semi-formal attire" },
  cel: { x: 327.5, y: 6848.0, w: 328.0, h: 50.0, n: 11, ms: 80, delay: 0, label: "Celebration" },
  ent: { x: 158.5, y: 8003.0, w: 563.5, h: 68.0, n: 17, ms: 75, delay: 0, label: "Wedding Entourage" },
  cd2: { x: 225.0, y: 10695.5, w: 420.0, h: 87.5, n: 8, ms: 110, delay: 0, label: "the days" },
  see: { x: 111.5, y: 11026.5, w: 662.5, h: 100.5, n: 14, ms: 85, delay: 0, label: "See you there!" },
};
function Script({ id }: { id: string }) {
  const c = SCR[id];
  return <ScriptWipe label={c.label} item={{ name: id, src: `/assets/flow/script-${id}.webp`, x: 0, y: 0, w: 0, h: 0, n: c.n, ms: c.ms, delay: c.delay ?? 0 }}
    boxStyle={{ left: u(c.x), top: u(Y(c.y)), width: u(c.w), height: u(c.h) }} />;
}

// ---- building blocks -------------------------------------------------------------------------------------------------
type TxtProps = {
  id: string;            // key into flow-sizes.json (font size in design px)
  grp?: string;          // optional shared key (same size + spacing for a whole group of lines)
  cy: number;            // vertical centre of the line (design px)
  def: number;           // default font size if flow-sizes.json has none yet
  cls?: string;          // font / style class
  x?: number; w?: number; // box (default: the full width, centred)
  align?: 'left' | 'center' | 'right';
  ls?: number;           // letter spacing in em
  target?: number;       // width of this text in the Canva video (used only to measure/adjust the size)
  delay?: number;
  type?: boolean;        // typewriter (script text) instead of the soft rise
  speed?: number;
  children: React.ReactNode;
};
function Txt({ id, grp, cy, def, cls = '', x = 0, w = 886, align = 'center', ls, target, delay = 0, type, speed = 70, children }: TxtProps) {
  const key = grp ?? id;
  const size = SZ[key] ?? def;
  const lsv = SZ[`${key}_ls`] ?? ls;
  const style: React.CSSProperties = { top: u(Y(cy) - size * 0.6), left: u(x), width: u(w), fontSize: u(size), textAlign: align, lineHeight: 1.2, ...(lsv != null ? { letterSpacing: `${lsv}em` } : {}) };
  const inner = <span className="tx" data-id={key} data-w={target} data-size={size}>{type && typeof children === 'string' ? <Typed text={children} delay={delay} speed={speed} /> : children}</span>;
  return <div className={`fl-t ${cls}`} style={style}>{type ? inner : <Rise as="div" delay={delay}>{inner}</Rise>}</div>;
}
function Img({ src, x, y, w, rot = 0, cls = '', alt = '' }: { src: string; x: number; y: number; w: number; rot?: number; cls?: string; alt?: string }) {
  return <img className={`fl-img ${cls}`} src={src} alt={alt} aria-hidden={alt ? undefined : true} decoding="async" draggable={false}
    style={{ left: u(x), top: u(Y(y)), width: u(w), ...(rot ? { transform: `rotate(${rot}deg)` } : {}) }} />;
}

// Wedding entourage (white text on the maroon card). Names are exactly as on the Canva page.
const sponsorsL = ['Mr. Hospecio Z. Lerias', 'Engr. Noriel B. Nakila', 'Mr. Christino B. Abay-Abay', 'Mr. Moises Tagsip', 'Mr. Eduardo A. Patigdas', 'Mr. Cenon E. Canillo'];
const sponsorsR = ['Ms. Darlene D. Carcedo', 'Ar. Colette G. Nakila', 'Mrs. Guillerma B. Abay-Abay', 'Mrs. Rosalinda Tagsip', 'Mrs. Irene V. Patigdas', 'Mrs. Irenea Canillo'];

function Lines({ lines, cy, pitch, ...rest }: { lines: string[]; cy: number; pitch: number } & Omit<TxtProps, 'cy' | 'children' | 'id'> & { id: string }) {
  // a leading "♥ " becomes the small red heart used by the Canva bullets
  return <>{lines.map((t, i) => <Txt key={i} {...rest} id={rest.id} cy={cy + i * pitch}>{t.startsWith('♥ ') ? <><span className="fl-heart">♥</span>{t.slice(1)}</> : t}</Txt>)}</>;
}

export default async function Home() {
  const guest = await guestOnly();
  const gname = guest.name;
  // the guest's name is the biggest line after WELCOME!; very long names shrink so they still fit on one line
  const nameSize = Math.max(30, Math.min(SZ.guest ?? 58, 58 * Math.min(1, 24 / Math.max(24, gname.length))));
  return <main className="scroll-invite" aria-label="Wedding invitation">
    <GuestLiveSync />
    {!guest.invitationOpenedAt && <MarkOpened />}
    <FloatingMenu />
    <PetalRain />
    <noscript><style>{'.ty .tc,.rv{opacity:1!important;transform:none!important}'}</style></noscript>
    <div className="scroll-column">
      <div className="scroll-page fl-cq">
        <div className="fl" style={{ height: u(Y(FLOW_HEIGHT)) }}>

          {/* 1 — Welcome */}
          <Img src="/assets/design/rings-line.png" x={268} y={92} w={350} />
          <Script id="title" />
          <Txt id="welcome" cy={455} def={84} cls="fl-bod fl-reg" target={436} delay={200}>WELCOME!</Txt>
          <Txt id="guest" cy={598} def={nameSize} cls="fl-bod fl-it" delay={500}>{gname}</Txt>
          <Txt id="w1" cy={712} def={25} cls="fl-bod fl-reg" ls={0.02} target={475} delay={700}>A special day, a beautiful celebration,</Txt>
          <Txt id="w2" cy={750} def={25} cls="fl-bod fl-reg" ls={0.02} target={398} delay={800}>and a place reserved just for you.</Txt>
          <Txt id="w3" cy={788} def={25} cls="fl-bod fl-it" ls={0.02} target={396} delay={900}>We can&apos;t wait to celebrate with you!</Txt>

          {/* 2 — flower garland, families, names */}
          <Img src="/assets/flow/garland.webp" x={0} y={1000} w={886} />
          <Txt id="tw1" grp="tw" cy={1382} def={24} cls="fl-bod fl-reg" ls={0.06} target={205}>TOGETHER WITH</Txt>
          <Txt id="tw2" grp="tw" cy={1424} def={24} cls="fl-bod fl-reg" ls={0.06} target={201}>THEIR FAMILIES</Txt>
          <Script id="marvin" />
          <Txt id="amp" cy={1622} def={26} cls="fl-bod fl-reg" target={22} delay={700}>&amp;</Txt>
          <Script id="carmela" />

          {/* 3 — invitation */}
          <Img src="/assets/flow/tilt.webp" x={75} y={1796} w={738} />
          <Txt id="j1" grp="inv" cy={3220} def={24} cls="fl-bod fl-reg" ls={0.1} target={417}>JOYFULLY INVITE YOU TO</Txt>
          <Txt id="j2" grp="inv" cy={3256} def={24} cls="fl-bod fl-reg" ls={0.1} target={455} delay={100}>CELEBRATE THEIR WEDDING</Txt>
          {/* date line: the 8 is centred on the page and both "|" dividers sit the same distance from it (the weekday box is right-aligned to the left divider, the month box starts at the right divider) */}
          <Txt id="d1" grp="dt" cy={3321} def={25} cls="fl-bod fl-reg" ls={0.2} x={0} w={395.4} align="right" target={210} delay={200}>FRIDAY |</Txt>
          <Txt id="d8" cy={3321} def={128} cls="fl-bod fl-reg" x={393.6} w={100} target={50} delay={300}>8</Txt>
          <Txt id="d2" grp="dt" cy={3321} def={25} cls="fl-bod fl-reg" ls={0.2} x={501.5} w={300} align="left" target={175} delay={400}>| JAN 2027</Txt>
          {/* the time is highlighted (white + baby-pink badge) so guests see it first, then the church picture, then the venue + address */}
          <Txt id="time" cy={3425} def={34} cls="fl-bod fl-b" ls={0.04} delay={300}><span className="fl-time">At one o&apos;clock in the afternoon</span></Txt>
          <div style={{ position: 'absolute', left: u(113), top: u(Y(3492)), width: u(660) }}>
            <Rise as="div" delay={150}>
              <a className="fl-church fl-bod" href={MAPS_URL} target="_blank" rel="noopener noreferrer" aria-label="Open the church location in Google Maps">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/flow/church.webp" width={1000} height={657} loading="lazy" decoding="async" draggable={false} alt="Archdiocesan Shrine of the Immaculate Heart of Mary, Minglanilla, Cebu" />
                <span className="fl-church-tag">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" /></svg>
                  VIEW LOCATION
                </span>
              </a>
            </Rise>
          </div>
          {/* venue + address: same size as the "Thank you for being such a..." text (regular, not bold) */}
          <Txt id="v1" grp="venue" cy={4016} def={33} cls="fl-bod fl-reg" ls={0.05} delay={400}>Archdiocesan Shrine of the</Txt>
          <Txt id="v2" grp="venue" cy={4054} def={33} cls="fl-bod fl-reg" ls={0.05} delay={500}>Immaculate Heart of Mary</Txt>
          <Txt id="v3" grp="venue" cy={4092} def={33} cls="fl-bod fl-reg" ls={0.05} delay={600}>@ 18 De Julio Street, Poblacion Ward III,</Txt>
          <Txt id="v4" grp="venue" cy={4130} def={33} cls="fl-bod fl-reg" ls={0.05} delay={700}>Minglanilla, 6046 Cebu</Txt>

          {/* 4 — dress code */}
          <Img src="/assets/flow/rose-solo.webp" x={279} y={4183} w={499} />
          <Txt id="dress" cy={4563} def={62} cls="fl-bod fl-reg" ls={0.01} target={397}>DRESS CODE</Txt>
          <Txt id="dc1" cy={4698} def={33} cls="fl-bod fl-it" target={588} delay={100}>We would love to see our guests dressed in</Txt>
          <Script id="semi" />
          <Txt id="dc2" cy={4822} def={33} cls="fl-bod fl-it" target={542} delay={100}>that complements our wedding theme.</Txt>
          <Img src="/assets/flow/silhouette.webp" x={368} y={4883} w={146} />
          <div className="fl-bar" style={{ left: u(35), top: u(Y(5205)), width: u(810), height: u(111) }} />
          <Txt id="theme" cy={5340} def={30} cls="fl-bod fl-reg" ls={0.06} target={241}>Our theme colors</Txt>

          {/* 5 — the two moving photos (they play by themselves while you scroll, cannot be paused) + reception */}
          <PolaroidVideo className="fl-pv" style={{ left: u(359 - 167.5), top: u(Y(6242) - 221.5), width: u(335), height: u(443), transform: 'rotate(-8.2deg)', zIndex: 1 }}
            src="/video/toast.mp4" poster="/video/toast-poster.jpg" label="Champagne toast" />
          <PolaroidVideo className="fl-pv" style={{ left: u(581 - 162), top: u(Y(6561) - 217.5), width: u(324), height: u(435), transform: 'rotate(12deg)', zIndex: 2 }}
            src="/video/cake.mp4" poster="/video/cake-poster.jpg" label="Cutting the wedding cake" />
          <Txt id="the" cy={6878} def={34} cls="fl-bod fl-reg" ls={0.04} x={239} w={90} align="left" target={75}>THE</Txt>
          <Script id="cel" />
          <Txt id="cont" cy={6911} def={34} cls="fl-bod fl-reg" ls={0.04} x={246} w={260} align="left" target={230} delay={300}>CONTINUES!</Txt>
          <Img src="/assets/design/wine-glasses.png" x={382} y={6971} w={129} />
          <Txt id="r1" cy={7134} def={26} cls="fl-bod fl-reg" ls={0.03} target={474}>Please join us for our wedding reception at</Txt>
          <Txt id="r2" cy={7188} def={46} cls="fl-bod fl-it" ls={0.02} target={455} delay={100}>Los Compañeros Garden</Txt>
          <Txt id="r3" cy={7244} def={24} cls="fl-bod fl-it" ls={0.03} target={431} delay={200}>Lower Pakigne, Minglanilla, Cebu 6046</Txt>
          <Img src="/assets/flow/cluster-b.webp" x={141} y={7375} w={640} />

          {/* 6 — Wedding Entourage (maroon card) */}
          <div className="fl-card" style={{ left: u(35), top: u(Y(7953)), width: u(816), height: u(1389), borderRadius: u(48) }} />
          <Script id="ent" />
          <Txt id="lab" cy={8114} def={23} cls="fl-bod fl-w fl-b" grp="el" target={254}>Parents of the Groom</Txt>
          <Txt id="nam" cy={8143} def={23} cls="fl-bod fl-w fl-it" grp="en" target={592}>Mr. Marcelo B. Cuysona &amp; Mrs. Juanita Cuysona</Txt>
          <Txt id="lab2" cy={8208} def={23} cls="fl-bod fl-w fl-b" grp="el">Parents of the Bride</Txt>
          <Txt id="nam2" cy={8234} def={23} cls="fl-bod fl-w fl-it" grp="en" target={574}>Mr. Genaro E. Canillo &amp; Mrs. Panfila O. Canillo</Txt>
          <Txt id="lab3" cy={8299} def={23} cls="fl-bod fl-w fl-b" grp="el">Principal Sponsors</Txt>
          <Lines id="sp1" lines={sponsorsL} cy={8334} pitch={25} def={23} cls="fl-bod fl-w fl-it" grp="en" x={62} w={360} align="center" />
          <Lines id="sp2" lines={sponsorsR} cy={8334} pitch={25} def={23} cls="fl-bod fl-w fl-it" grp="en" x={454} w={380} align="left" />
          <Txt id="lab4" cy={8714} def={23} cls="fl-bod fl-w fl-b" grp="el" x={55} w={380}>Best Man</Txt>
          <Txt id="lab5" cy={8714} def={23} cls="fl-bod fl-w fl-b" grp="el" x={416} w={380}>Maid of Honor</Txt>
          <Txt id="n4" cy={8738} def={23} cls="fl-bod fl-w fl-it" grp="en" x={55} w={380}>Mr. Romeo C. Trazo</Txt>
          <Txt id="n5" cy={8738} def={23} cls="fl-bod fl-w fl-it" grp="en" x={416} w={380}>Ms. Maria Era O. Canillo</Txt>
          <Txt id="lab6" cy={8799} def={23} cls="fl-bod fl-w fl-b" grp="el" x={55} w={380}>Groom&apos;s Men</Txt>
          <Txt id="lab7" cy={8799} def={23} cls="fl-bod fl-w fl-b" grp="el" x={416} w={380}>Bride&apos;s Maids</Txt>
          <Lines id="n6" lines={['Mr. Dave Ricabo', 'Mr. Andres Magdua', 'Mr. Nerlith Felisilda']} cy={8823} pitch={23} def={23} cls="fl-bod fl-w fl-it" grp="en" x={55} w={380} />
          <Lines id="n7" lines={['Ms. Chanine F. Sevilla', 'Ms. Jill Christine L. Maputol', 'Ms. Sarah Mae D. Estella']} cy={8823} pitch={23} def={23} cls="fl-bod fl-w fl-it" grp="en" x={416} w={380} />
          <Txt id="lab8" cy={8922} def={23} cls="fl-bod fl-w fl-b" grp="el">Cord</Txt>
          <Txt id="n8" cy={8948} def={23} cls="fl-bod fl-w fl-it" grp="en">Mr. Julius F. Cuysona &amp; Mrs. Charis Cuysona</Txt>
          <Txt id="lab9" cy={9005} def={23} cls="fl-bod fl-w fl-b" grp="el">Candle</Txt>
          <Txt id="n9" cy={9029} def={23} cls="fl-bod fl-w fl-it" grp="en">Mr. Jobil Abaniel &amp; Mrs. Johan C. Abaniel</Txt>
          <Txt id="lab10" cy={9087} def={23} cls="fl-bod fl-w fl-b" grp="el">Veil</Txt>
          <Txt id="n10a" cy={9112} def={23} cls="fl-bod fl-w fl-it" grp="en">Engr. Jerome A. Mepieza &amp; Mrs. Maria Matheza C.</Txt>
          <Txt id="n10b" cy={9137} def={23} cls="fl-bod fl-w fl-it" grp="en">Mepieza</Txt>
          <Txt id="lab11" cy={9182} def={23} cls="fl-bod fl-w fl-b" grp="el">Coin Bearer</Txt>
          <Txt id="n11" cy={9205} def={23} cls="fl-bod fl-w fl-it" grp="en">Yohan Aiden C. Abaniel</Txt>
          <Txt id="lab12" cy={9258} def={23} cls="fl-bod fl-w fl-b" grp="el">Ring Bearer</Txt>
          <Txt id="n12" cy={9284} def={23} cls="fl-bod fl-w fl-it" grp="en">Lex Pierre Lucas C. Mepieza</Txt>
          <Txt id="lab13" cy={9335} def={23} cls="fl-bod fl-w fl-b" grp="el">Bible Bearer</Txt>
          <Txt id="n13" cy={9361} def={23} cls="fl-bod fl-w fl-it" grp="en">Paul Jet Xander C. Mepieza</Txt>
          <Txt id="lab14" cy={9412} def={23} cls="fl-bod fl-w fl-b" grp="el">Flower Girls</Txt>
          <Lines id="n14" lines={['Chelszea Von Mecha Y. Canillo', 'Kris Julienne Caballo']} cy={9435} pitch={24} def={23} cls="fl-bod fl-w fl-it" grp="en" />

          {/* 7 — gentle reminders */}
          <Img src="/assets/flow/cluster-small.webp" x={348} y={9571} w={186} />
          <Txt id="gr2" cy={9759} def={36} cls="fl-bod fl-b" ls={0.14}>GENTLE REMINDERS</Txt>
          {/* same size as the "Thank you" text, regular weight; each reminder is wrapped so no line is wider than the page */}
          <Lines id="rem1" grp="rem2" cy={9835} pitch={36} def={33} cls="fl-bod fl-reg" ls={0.04} lines={[
            '♥ Admission is strictly by invitation',
            'only. Please present your invitation',
            'and seat # upon arrival.']} />
          <Lines id="rem2" grp="rem2" cy={9957} pitch={36} def={33} cls="fl-bod fl-reg" ls={0.04} lines={[
            '♥ Due to venue capacity, we can only',
            'accommodate the guests whose names',
            'are indicated on the invitation.']} />
          <Lines id="rem3" grp="rem2" cy={10079} pitch={36} def={33} cls="fl-bod fl-reg" ls={0.04} lines={[
            '♥ We respectfully request no',
            'additional guests or uninvited',
            'children unless their names are',
            'included on the invitation.']} />
          <Lines id="rem4" grp="rem2" cy={10237} pitch={36} def={33} cls="fl-bod fl-reg" ls={0.04} lines={[
            '♥ The ceremony will begin promptly.',
            'We appreciate your punctuality.']} />

          {/* 8 — counting down */}
          <Txt id="cd1" cy={10682} def={30} cls="fl-bod fl-reg" ls={0.06} target={268}>Counting Down</Txt>
          <Script id="cd2" />
          {/* live countdown (days / hours / minutes / seconds) to 8 January 2027, 1:00 PM; special messages on the wedding day and after */}
          <div style={{ position: 'absolute', left: u(80), top: u(Y(10783) + 40), width: u(726) }}>
            <Rise as="div" delay={150}><div className="fl-bod"><WeddingCountdown /></div></Rise>
          </div>
          <Txt id="p1" cy={10838} def={31} cls="fl-bod fl-bi" ls={0.1} target={524}>Thank you for being such a</Txt>
          <Txt id="p2" cy={10888} def={31} cls="fl-bod fl-bi" ls={0.1} delay={100}>meaningful part of our</Txt>
          <Txt id="p3" cy={10938} def={31} cls="fl-bod fl-bi" ls={0.1} delay={200}>journey. We can&apos;t wait to</Txt>
          <Txt id="p4" cy={10988} def={31} cls="fl-bod fl-bi" ls={0.1} delay={300}>celebrate with you!</Txt>
          <Script id="see" />
          <Img src="/assets/flow/cluster-end.webp" x={98} y={11755} w={702} />
        </div>
      </div>
    </div>
  </main>;
}
