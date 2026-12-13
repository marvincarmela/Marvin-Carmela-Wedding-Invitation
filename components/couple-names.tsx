// Renders "Marvin & Carmela" so the names (Sacramento) and the ampersand (Ephesis)
// can use different script fonts. Falls back gracefully for any custom text.
export function CoupleNames({text,breakAfterAmp=false}:{text:string;breakAfterAmp?:boolean}){
  const parts=text.split(/\s*&\s*/);
  if(parts.length!==2) return <span className="cn-name">{text}</span>;
  return <>
    <span className="cn-name">{parts[0]}</span>{' '}<span className="cn-amp">&amp;</span>{breakAfterAmp?<br/>:' '}<span className="cn-name">{parts[1]}</span>
  </>;
}
