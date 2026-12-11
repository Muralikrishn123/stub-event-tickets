/** Builds a minimal .ics calendar file for a booked event. */
function icsDate(value) {
  return new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function escapeText(text) {
  return String(text).replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
}

export function buildIcs(booking) {
  const { event } = booking;
  const start = new Date(event.startsAt);
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000); // assume a 3 hour event
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Stub//Event Tickets//EN',
    'BEGIN:VEVENT',
    `UID:${booking.id}@stub`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${escapeText(event.name)}`,
    `LOCATION:${escapeText(event.venue)}`,
    `DESCRIPTION:${escapeText(`${booking.tickets} ticket(s), booking ${booking.id}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadIcs(booking) {
  const blob = new Blob([buildIcs(booking)], { type: 'text/calendar' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${booking.event.code}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}
