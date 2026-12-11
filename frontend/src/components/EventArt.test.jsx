import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import EventArt from './EventArt';

const event = { code: 'HAMLET-RB', name: 'Hamlet', category: 'theatre', imageUrl: null };

describe('<EventArt />', () => {
  it('shows the event photo when there is one', () => {
    render(<EventArt event={{ ...event, imageUrl: 'https://images.pexels.com/x.jpeg' }} />);

    expect(screen.getByRole('img', { name: 'Hamlet' })).toHaveAttribute('src', 'https://images.pexels.com/x.jpeg');
  });

  it('draws category artwork when there is no photo', () => {
    render(<EventArt event={event} />);

    const art = screen.getByRole('img', { name: 'Hamlet artwork' });
    expect(art.tagName.toLowerCase()).toBe('svg');
    expect(art).toHaveAttribute('data-art', 'theatre');
  });

  it('falls back to artwork if the photo fails to load', () => {
    render(<EventArt event={{ ...event, imageUrl: 'https://broken.example/x.jpg' }} />);

    fireEvent.error(screen.getByRole('img', { name: 'Hamlet' }));

    expect(screen.getByRole('img', { name: 'Hamlet artwork' })).toBeInTheDocument();
  });

  it.each(['concert', 'conference', 'sports', 'theatre'])('has artwork for %s', (category) => {
    render(<EventArt event={{ ...event, category }} />);

    expect(screen.getByRole('img', { name: 'Hamlet artwork' })).toHaveAttribute('data-art', category);
  });
});
