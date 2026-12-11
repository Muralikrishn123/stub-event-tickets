import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import BookingSheet from './BookingSheet';

const event = {
  id: 'e1',
  code: 'IPL-FIN',
  name: 'IPL Final',
  venue: 'Rajiv Gandhi Stadium, Hyderabad',
  category: 'sports',
  startsAt: '2026-12-20T14:00:00Z',
  price: 1500,
  seatsAvailable: 3,
};

function setup(props = {}) {
  const onConfirm = vi.fn().mockResolvedValue({
    id: 'b1',
    tickets: 2,
    unitPrice: 1500,
    totalPrice: 3000,
    status: 'confirmed',
    bookedAt: '2026-12-12T10:00:00Z',
    event,
  });
  render(
    <MemoryRouter>
      <BookingSheet event={event} onConfirm={onConfirm} onClose={() => {}} {...props} />
    </MemoryRouter>,
  );
  return { onConfirm };
}

describe('<BookingSheet />', () => {
  it('starts at one ticket with a live receipt', () => {
    setup();

    expect(screen.getByLabelText('Tickets')).toHaveTextContent('1');
    expect(screen.getByTestId('receipt-total')).toHaveTextContent('₹1,500');
  });

  it('updates the total as tickets are added', async () => {
    setup();

    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));

    expect(screen.getByLabelText('Tickets')).toHaveTextContent('2');
    expect(screen.getByTestId('receipt-total')).toHaveTextContent('₹3,000');
  });

  it('cannot go below 1 or above the seats available', async () => {
    setup();
    const add = screen.getByRole('button', { name: 'Add a ticket' });
    const remove = screen.getByRole('button', { name: 'Remove a ticket' });

    expect(remove).toBeDisabled();
    await userEvent.click(add);
    await userEvent.click(add);
    expect(screen.getByLabelText('Tickets')).toHaveTextContent('3');
    expect(add).toBeDisabled();
  });

  it('confirms the chosen number of tickets and prints the ticket', async () => {
    const { onConfirm } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));
    await userEvent.click(screen.getByRole('button', { name: /confirm/i }));

    expect(onConfirm).toHaveBeenCalledWith(event, 2);
    expect(await screen.findByText(/enjoy the show/i)).toBeInTheDocument();
  });

  it('shows the server’s reason when booking fails', async () => {
    setup({ onConfirm: vi.fn().mockRejectedValue(new Error('Only 1 seats are available')) });

    await userEvent.click(screen.getByRole('button', { name: /confirm/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seats are available');
  });
});
