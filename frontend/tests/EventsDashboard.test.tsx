import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { EventsPage } from '../src/pages/EventsPage';
import { AuthContext } from '../src/context/AuthContext';
import * as eventsApi from '../src/api/events';
import * as bookingsApi from '../src/api/bookings';

vi.mock('../src/api/events');
vi.mock('../src/api/bookings');

describe('EventsPage (Search & Book flow)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  function renderEventsPage() {
    return render(
      <MemoryRouter>
        <AuthContext.Provider
          value={{
            user: { id: 'u1', name: 'Aryan', email: 'a@b.com', role: 'USER' },
            token: 'jwt-token',
            isLoading: false,
            login: vi.fn(),
            register: vi.fn(),
            logout: vi.fn(),
          }}
        >
          <EventsPage />
        </AuthContext.Provider>
      </MemoryRouter>,
    );
  }

  it('loads upcoming events, supports search filtering, and completes ticket booking', async () => {
    const user = userEvent.setup();
    const initialEvents = [
      {
        id: 'e1',
        eventCode: 'JAZZ-01',
        name: 'Midnight Jazz',
        venue: 'Blue Note',
        category: 'concert',
        dateTime: '2027-06-01T19:00:00.000Z',
        ticketPrice: 50,
        seatsAvailable: 10,
      },
    ];
    const afterBookEvents = [{ ...initialEvents[0], seatsAvailable: 8 }];

    vi.mocked(eventsApi.fetchUpcomingEvents)
      .mockResolvedValueOnce(initialEvents)
      .mockResolvedValueOnce(afterBookEvents);
    vi.mocked(eventsApi.searchEvents).mockResolvedValue(initialEvents);
    vi.mocked(bookingsApi.bookEventTickets).mockResolvedValue({
      id: 'b1',
      userId: 'u1',
      eventId: 'e1',
      tickets: 2,
      totalPrice: 100,
      status: 'confirmed',
      bookedAt: '2027-01-01T10:00:00.000Z',
      event: initialEvents[0],
    });

    renderEventsPage();

    expect(await screen.findByText('Midnight Jazz')).toBeInTheDocument();

    // Test search form calls searchEvents
    await user.type(screen.getByLabelText(/event name/i), 'Jazz');
    await user.click(screen.getByRole('button', { name: /search/i }));
    await waitFor(() => {
      expect(eventsApi.searchEvents).toHaveBeenCalledWith(
        'jwt-token',
        expect.objectContaining({ name: 'Jazz' }),
      );
    });

    // Open booking modal and book 2 tickets
    await user.click(screen.getByRole('button', { name: /book/i }));
    const qtyInput = await screen.findByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingsApi.bookEventTickets).toHaveBeenCalledWith('jwt-token', 'e1', 2);
    });
    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();
  });
});

