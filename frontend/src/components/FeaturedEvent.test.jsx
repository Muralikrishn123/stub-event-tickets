import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FeaturedEvent from './FeaturedEvent';

const NOW = new Date('2026-12-12T00:00:00Z');
const event = {
  id: 'e1',
  code: 'NEON-NIGHTS',
  name: 'Neon Nights Festival',
  venue: 'Gachibowli Stadium, Hyderabad',
  category: 'concert',
  startsAt: '2026-12-14T03:04:05Z',
  price: 2499,
  seatsAvailable: 200,
  totalSeats: 1000,
};

describe('<FeaturedEvent />', () => {
  it('headlines the event with a ticking countdown', () => {
    render(<FeaturedEvent event={event} now={NOW} onBook={() => {}} />);

    expect(screen.getByRole('heading', { name: 'Neon Nights Festival' })).toBeInTheDocument();
    const timer = screen.getByRole('timer');
    expect(timer).toHaveTextContent('02days');
    expect(timer).toHaveTextContent('03hrs');
    expect(timer).toHaveTextContent('04min');
    expect(timer).toHaveTextContent('05sec');
  });

  it('shows how fast it is selling from the real seat numbers', () => {
    render(<FeaturedEvent event={event} now={NOW} onBook={() => {}} />);

    expect(screen.getByText('Selling fast · 80% sold')).toBeInTheDocument();
  });

  it('books from the banner', async () => {
    const onBook = vi.fn();
    render(<FeaturedEvent event={event} now={NOW} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: /grab tickets/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });
});
