export function HeartLoader({label='Loading...'}:{label?:string}) {
 return <span className="wedding-heart-loader" role="status" aria-live="polite"><svg className="wedding-heart-spinner" viewBox="0 0 100 100" aria-hidden="true"><path className="wedding-heart-track" d="M50 86 C39 76 8 54 8 32 C8 10 38 8 50 28 C62 8 92 10 92 32 C92 54 61 76 50 86Z"/><path className="wedding-heart-progress" d="M50 86 C39 76 8 54 8 32 C8 10 38 8 50 28 C62 8 92 10 92 32 C92 54 61 76 50 86Z"/></svg><span>{label}</span></span>;
}
