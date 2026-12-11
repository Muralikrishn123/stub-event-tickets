import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import MyBookingsPage from './MyBookingsPage';
import { api } from '../api/client';

vi.mock('../api/client', () => ({
  api: { myBookings: vi.fn(), cancelBooking: vi.fn() },
}));

const futureEvent = {
  id: 'e1',
  code: 'TED-HYD',
  name: 'TEDx Hyderabad',
  venue: 'HICC',
  category: 'conference',
  startsAt: '2099-01-10T05:00:00Z',
};
const pastEvent = { ...futureEvent, id: 'e2', code: 'OLD-1', name: 'Last Year Gala', startsAt: '2020-01-01T00:00:00Z' };

const confirmed = { id: 'b1aaaaaa', tickets: 2, unitPrice: 999, totalPrice: 1998, status: 'confirmed', bookedAt: '2026-12-01T00:00:00Z', event: futureEvent };
const past = { ...confirmed, id: 'b2bbbbbb', event: pastEvent };
const cancelled = { ...confirmed, id: 'b3cccccc', status: 'cancelled' };

function renderPage() {
  return render(
    <MemoryRouter>
      <MyBookingsPage />
    </MemoryRouter>,
  );
}

describe('<MyBookingsPage />', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.myBookings.mockResolvedValue({ bookings: [confirmed, past, cancelled] });
  });

  it('is titled My Bookings, as the requirements name it', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { level: 1, name: 'My Bookings' })).toBeInTheDocument();
  });

  it('lists every booking with a Cancel button only where cancelling is allowed', async () => {
    renderPage();

    const tickets = await screen.findAllByRole('listitem');
    expect(tickets).toHaveLength(3);
    expect(within(tickets[0]).getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    expect(within(tickets[1]).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
    expect(within(tickets[2]).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
  });

  it('asks for confirmation, cancels, and marks the ticket void', async () => {
    api.cancelBooking.mockResolvedValue({ booking: { ...confirmed, status: 'cancelled' } });
    renderPage();

    const [first] = await screen.findAllByRole('listitem');
    await userEvent.click(within(first).getByRole('button', { name: /cancel/i }));
    await userEvent.click(within(first).getByRole('button', { name: /yes, tear it/i }));

    expect(api.cancelBooking).toHaveBeenCalledWith('b1aaaaaa');
    expect(await within(first).findByText('Void')).toBeInTheDocument();
  });

  it('shows an empty state when there are no bookings', async () => {
    api.myBookings.mockResolvedValue({ bookings: [] });
    renderPage();

    expect(await screen.findByText(/no tickets yet/i)).toBeInTheDocument();
  });
});
