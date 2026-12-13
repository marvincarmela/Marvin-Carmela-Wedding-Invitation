'use client';
import { useEffect, useState } from 'react';
import { api } from './admin-utils';
type Row = { attending: boolean; message: string | null; updated_at: string; guests: { name: string } | { name: string }[] | null };
const nameOf = (g: Row['guests']) => Array.isArray(g) ? g[0]?.name : g?.name;
export function RsvpAdmin() {
  const [rows, setRows] = useState<Row[]>([]); const [loading, setLoading] = useState(true); const [err, setErr] = useState('');
  useEffect(() => { void api<{ data: Row[] }>('/api/admin/rsvps').then(r => setRows(r.data || [])).catch(e => setErr(String(e))).finally(() => setLoading(false)); }, []);
  const yes = rows.filter(r => r.attending).length;
  return <section className="admin-panel"><h2>Guest responses</h2>
    {loading ? <p>Loading…</p> : <>
      <p><b>{yes}</b> attending · <b>{rows.length - yes}</b> not attending · {rows.length} responses</p>
      {rows.length === 0 ? <p className="empty-state">No responses yet.</p> : <div className="table-wrap"><table><thead><tr><th>Guest</th><th>Attending</th><th>Message</th><th>Updated</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}><td>{nameOf(r.guests) || '—'}</td><td>{r.attending ? 'Yes' : 'No'}</td><td>{r.message || ''}</td><td>{new Date(r.updated_at).toLocaleString('en-PH')}</td></tr>)}</tbody></table></div>}
    </>}
    {err && <p role="alert" className="admin-notice">{err}</p>}</section>;
}
