import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { ToastProvider, useToast } from './ToastContext';

function Trigger() {
  const toast = useToast();
  return <button onClick={() => toast.show('Booked 2 tickets')}>go</button>;
}

describe('toasts', () => {
  afterEach(() => vi.useRealTimers());

  it('announces a message and hides it after a few seconds', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );

    act(() => screen.getByText('go').click());
    expect(screen.getByRole('status')).toHaveTextContent('Booked 2 tickets');

    act(() => vi.advanceTimersByTime(5000));
    expect(screen.queryByText('Booked 2 tickets')).not.toBeInTheDocument();
  });
});
