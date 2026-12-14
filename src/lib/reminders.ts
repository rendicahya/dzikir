import { sessionLabel } from './data';
import type { Session } from './types';

/**
 * Daily reminders are added to the user's calendar app: a web app on GitHub
 * Pages has no push server, and browsers cannot schedule local notifications,
 * whereas calendar alarms fire reliably on every platform even when the app is
 * closed.
 */

const appUrl = () => location.origin + import.meta.env.BASE_URL;
const pad = (n: number) => String(n).padStart(2, '0');

/** Today at `time` (HH:MM) as a floating iCalendar date-time, plus the end 15 minutes later. */
function stamps(time: string): [string, string] {
  const [h, m] = time.split(':').map(Number);
  const start = new Date();
  start.setHours(h, m, 0, 0);
  const end = new Date(start.getTime() + 15 * 60 * 1000);
  const fmt = (d: Date) =>
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  return [fmt(start), fmt(end)];
}

const details = (session: Session) =>
  `Waktunya membaca ${sessionLabel[session].toLowerCase()}.\n${appUrl()}#/${session}`;

/** Escapes text for an iCalendar TEXT value. */
const ics = (s: string) => s.replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');

export function calendarFile(times: Record<Session, string>): File {
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const events = (Object.keys(times) as Session[]).flatMap((session) => {
    const [start, end] = stamps(times[session]);
    return [
      'BEGIN:VEVENT',
      `UID:dzikir-${session}@${location.host || 'dzikir'}`,
      `DTSTAMP:${now}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      'RRULE:FREQ=DAILY',
      `SUMMARY:${ics(sessionLabel[session])}`,
      `DESCRIPTION:${ics(details(session))}`,
      `URL:${appUrl()}#/${session}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${ics(sessionLabel[session])}`,
      'TRIGGER:PT0S',
      'END:VALARM',
      'END:VEVENT',
    ];
  });
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Dzikir Pagi & Petang//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR',
  ];
  return new File([lines.join('\r\n') + '\r\n'], 'pengingat-dzikir.ics', { type: 'text/calendar' });
}

/** A Google Calendar "add event" link for one daily reminder. */
export function googleCalendarUrl(session: Session, time: string): string {
  const [start, end] = stamps(time);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: sessionLabel[session],
    dates: `${start}/${end}`,
    recur: 'RRULE:FREQ=DAILY',
    details: details(session),
    ctz: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
