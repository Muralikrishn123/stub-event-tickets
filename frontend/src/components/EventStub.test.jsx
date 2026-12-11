import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventStub from './EventStub';

const NOW = new Date('2026-12-12T10:00:00Z');
const event = {
  id: 'e1',
  code: 'CLD-2026',
  name: 'Coldplay: Music of the Spheres',
  venue: 'DY Patil Stadium, Mumbai',
  category: 'concert',
  startsAt: '2026-12-20T14:00:00Z',
  price: 4500,
  seatsAvailable: 120,
  totalSeats: 500,
};

describe('<EventStub />', () => {
  it('shows the event details printed on the ticket', () => {
    render(<EventStub event={event} now={NOW} onBook={() => {}} />);

    expect(screen.getByRole('heading', { name: event.name })).toBeInTheDocument();
    expect(screen.getByText(event.venue)).toBeInTheDocument();
    expect(screen.getByText('CLD-2026')).toBeInTheDocument();
    expect(screen.getByText('₹4,500')).toBeInTheDocument();
    expect(screen.getByText('120 seats left')).toBeInTheDocument();
  });

  it('calls onBook with the event when Book is pressed', async () => {
    const onBook = vi.fn();
    render(<EventStub event={event} now={NOW} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: /book/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables booking and stamps SOLD OUT when no seats remain', () => {
    render(<EventStub event={{ ...event, seatsAvailable: 0 }} now={NOW} onBook={() => {}} />);

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables booking once the event has started', () => {
    render(
      <EventStub event={{ ...event, startsAt: '2026-12-12T09:00:00Z' }} now={NOW} onBook={() => {}} />,
    );

    expect(screen.getByRole('button', { name: /doors closed/i })).toBeDisabled();
  });
});
