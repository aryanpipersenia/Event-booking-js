import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from '../src/components/EventCard';
import { EventItem } from '../src/types';

const baseEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'CONF-2027-01',
  name: 'Craftsmanship Summit',
  venue: 'Convention Center',
  category: 'conference',
  dateTime: '2027-06-15T14:00:00.000Z',
  ticketPrice: 99.5,
  seatsAvailable: 25,
};

describe('EventCard', () => {
  it('enables Book button for upcoming event with available seats and triggers onBook', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();

    render(<EventCard event={baseEvent} onBook={onBook} now={new Date('2027-01-01T00:00:00Z')} />);

    const bookBtn = screen.getByRole('button', { name: /book/i });
    expect(bookBtn).toBeEnabled();

    await user.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables Book button when event is sold out', () => {
    render(
      <EventCard
        event={{ ...baseEvent, seatsAvailable: 0 }}
        onBook={vi.fn()}
        now={new Date('2027-01-01T00:00:00Z')}
      />,
    );

    const bookBtn = screen.getByRole('button', { name: /sold out/i });
    expect(bookBtn).toBeDisabled();
  });

  it('disables Book button when event has already started', () => {
    render(
      <EventCard
        event={baseEvent}
        onBook={vi.fn()}
        now={new Date('2027-07-01T00:00:00Z')}
      />,
    );

    const bookBtn = screen.getByRole('button', { name: /started/i });
    expect(bookBtn).toBeDisabled();
  });
});

