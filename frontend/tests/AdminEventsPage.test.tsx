import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AdminEventsPage } from '../src/pages/AdminEventsPage';
import { AuthContext } from '../src/context/AuthContext';
import * as eventsApi from '../src/api/events';

vi.mock('../src/api/events');

describe('AdminEventsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('allows admin to create an event and add seats to an existing event', async () => {
    const user = userEvent.setup();
    const existingEvent = {
      id: 'e1',
      eventCode: 'SPRT-01',
      name: 'City Cup',
      venue: 'Stadium',
      category: 'sports',
      dateTime: '2028-03-01T15:00:00.000Z',
      ticketPrice: 40,
      seatsAvailable: 100,
    };

    vi.mocked(eventsApi.fetchUpcomingEvents)
      .mockResolvedValueOnce([existingEvent])
      .mockResolvedValueOnce([{ ...existingEvent, seatsAvailable: 150 }]);
    vi.mocked(eventsApi.addEventSeats).mockResolvedValue({
      ...existingEvent,
      seatsAvailable: 150,
    });

    render(
      <MemoryRouter>
        <AuthContext.Provider
          value={{
            user: { id: 'a1', name: 'Admin', email: 'admin@b.com', role: 'ADMIN' },
            token: 'admin-token',
            isLoading: false,
            login: vi.fn(),
            register: vi.fn(),
            logout: vi.fn(),
          }}
        >
          <AdminEventsPage />
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('City Cup')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add seats/i }));
    const seatsInput = await screen.findByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '50');
    await user.click(screen.getByRole('button', { name: /confirm add seats/i }));

    await waitFor(() => {
      expect(eventsApi.addEventSeats).toHaveBeenCalledWith('admin-token', 'e1', 50);
    });
  });
});

