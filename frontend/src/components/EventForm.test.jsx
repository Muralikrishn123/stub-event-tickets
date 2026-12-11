import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EventForm from './EventForm';

describe('<EventForm />', () => {
  it('submits a new event with numbers and an ISO date', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<EventForm onSubmit={onSubmit} onCancel={() => {}} />);

    await userEvent.type(screen.getByLabelText('Event code'), 'sun-25');
    await userEvent.type(screen.getByLabelText('Name'), 'Sunburn Arena');
    await userEvent.type(screen.getByLabelText('Venue'), 'Gachibowli Stadium');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'concert');
    await userEvent.type(screen.getByLabelText('Date & time'), '2099-03-01T19:30');
    await userEvent.type(screen.getByLabelText('Ticket price (₹)'), '1999');
    await userEvent.type(screen.getByLabelText('Seats'), '800');
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      code: 'SUN-25',
      name: 'Sunburn Arena',
      venue: 'Gachibowli Stadium',
      category: 'concert',
      startsAt: new Date('2099-03-01T19:30').toISOString(),
      price: 1999,
      imageUrl: null,
      seatsAvailable: 800,
    });
  });

  it('sends an optional poster image URL and previews it', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<EventForm onSubmit={onSubmit} onCancel={() => {}} />);

    await userEvent.type(screen.getByLabelText('Poster image URL (optional)'), 'https://example.com/poster.jpg');
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(screen.getByRole('img', { name: 'Poster preview' })).toHaveAttribute('src', 'https://example.com/poster.jpg');
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ imageUrl: 'https://example.com/poster.jpg' }));
  });

  it('does not send seats when editing (seats change only through Add seats)', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    const event = {
      id: 'e1',
      code: 'HAM-1',
      name: 'Hamlet',
      venue: 'Ravindra Bharathi',
      category: 'theatre',
      startsAt: '2099-05-01T13:30:00.000Z',
      price: 600,
      seatsAvailable: 50,
    };
    render(<EventForm event={event} onSubmit={onSubmit} onCancel={() => {}} />);

    await userEvent.clear(screen.getByLabelText('Ticket price (₹)'));
    await userEvent.type(screen.getByLabelText('Ticket price (₹)'), '750');
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ price: 750, code: 'HAM-1' }));
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty('seatsAvailable');
    expect(screen.queryByLabelText('Seats')).not.toBeInTheDocument();
  });

  it('shows the server error, such as a duplicate event code', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('Event code SUN-25 is already in use'));
    render(<EventForm onSubmit={onSubmit} onCancel={() => {}} />);

    await userEvent.type(screen.getByLabelText('Event code'), 'SUN-25');
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('already in use');
  });
});
