import { describe, it, expect } from 'vitest';
import { buildIcs } from './ics';

const booking = {
  id: 'b123',
  tickets: 2,
  event: {
    code: 'HAM-1',
    name: 'Hamlet; Act 1, Scene 1',
    venue: 'Ravindra Bharathi, Hyderabad',
    startsAt: '2026-12-18T12:30:00.000Z',
  },
};

describe('buildIcs', () => {
  const ics = buildIcs(booking);

  it('creates a single calendar event at the event start time', () => {
    expect(ics).toMatch(/^BEGIN:VCALENDAR\r\n/);
    expect(ics).toContain('DTSTART:20261218T123000Z');
    expect(ics).toContain('DTEND:20261218T153000Z');
    expect(ics).toContain('UID:b123@stub');
  });

  it('escapes commas and semicolons as the iCalendar format requires', () => {
    expect(ics).toContain('SUMMARY:Hamlet\\; Act 1\\, Scene 1');
    expect(ics).toContain('LOCATION:Ravindra Bharathi\\, Hyderabad');
  });
});
