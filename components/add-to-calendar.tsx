'use client';
import { CalendarDays } from './icons';

function esc(v: string) { return v.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }

// Builds a downloadable .ics (all-day event) in the browser: works with Apple, Google and Outlook calendars.
export function AddToCalendar({ date, title, location }: { date: string; title: string; location?: string }) {
  function download() {
    const day = date.replaceAll('-', '');
    const end = new Date(`${date}T00:00:00`); end.setDate(end.getDate() + 1);
    const endDay = `${end.getFullYear()}${String(end.getMonth() + 1).padStart(2, '0')}${String(end.getDate()).padStart(2, '0')}`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding//EN', 'BEGIN:VEVENT', `UID:${day}-wedding@invitation`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`, `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${endDay}`,
      `SUMMARY:${esc(title)}`, ...(location ? [`LOCATION:${esc(location)}`] : []), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'wedding.ics'; document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <button type="button" className="secondary-action cal-button" onClick={download}><CalendarDays size={16} /> Add to calendar</button>;
}
