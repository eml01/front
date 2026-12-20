import { CalendarEvent } from '@/pages/app/team/recruitment/types';
import moment, { Moment } from 'moment';

const utc = (m: Moment): string => m.clone().utc().format('YYYYMMDDTHHmmss') + 'Z';

export const googleCalendarUrl = (e: CalendarEvent): string => {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${utc(e.start)}/${utc(e.end)}`,
    details: e.description ?? '',
    location: e.location ?? '',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

export const outlookCalendarUrl = (e: CalendarEvent): string => {
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: e.title,
    startdt: e.start.toISOString(),
    enddt: e.end.toISOString(),
    body: e.description ?? '',
    location: e.location ?? '',
  });
  return `https://outlook.office.com/calendar/0/deeplink/compose?${params.toString()}`;
};

const escapeIcs = (s: string): string =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

export const buildIcs = (e: CalendarEvent, uid: string): string =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Shyfter//Recruitment//EN',
    'BEGIN:VEVENT',
    `UID:${uid}@shyfter`,
    `DTSTAMP:${utc(moment())}`,
    `DTSTART:${utc(e.start)}`,
    `DTEND:${utc(e.end)}`,
    `SUMMARY:${escapeIcs(e.title)}`,
    ...(e.description ? [`DESCRIPTION:${escapeIcs(e.description)}`] : []),
    ...(e.location ? [`LOCATION:${escapeIcs(e.location)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

export const downloadIcs = (e: CalendarEvent, uid: string, filename = 'interview.ics'): void => {
  const blob = new Blob([buildIcs(e, uid)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};
