import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { MyBookingsPage } from '../src/pages/MyBookingsPage';
import { AuthContext } from '../src/context/AuthContext';
import * as bookingsApi from '../src/api/bookings';
import { BookingItem } from '../src/types';

vi.mock('../src/api/bookings');

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('lists bookings and allows cancelling confirmed future bookings only', async () => {
    const user = userEvent.setup();
    const confirmedFuture: BookingItem = {
      id: 'b1',
      userId: 'u1',
      eventId: 'e1',
      tickets: 2,
      totalPrice: 120,
      status: 'confirmed',
      bookedAt: '2027-01-01T10:00:00.000Z',
      event: {
        id: 'e1',
        eventCode: 'CONF-01',
        name: 'Future Tech Conf',
        venue: 'Hall A',
        category: 'conference',
        dateTime: '2028-05-01T10:00:00.000Z',
        ticketPrice: 60,
        seatsAvailable: 40,
      },
    };
    const cancelledBooking: BookingItem = {
      id: 'b2',
      userId: 'u1',
      eventId: 'e2',
      tickets: 1,
      totalPrice: 50,
      status: 'cancelled',
      bookedAt: '2027-01-01T09:00:00.000Z',
      event: {
        id: 'e2',
        eventCode: 'JAZZ-02',
        name: 'Cancelled Show',
        venue: 'Hall B',
        category: 'concert',
        dateTime: '2028-06-01T10:00:00.000Z',
        ticketPrice: 50,
        seatsAvailable: 20,
      },
    };

    vi.mocked(bookingsApi.fetchMyBookings)
      .mockResolvedValueOnce([confirmedFuture, cancelledBooking])
      .mockResolvedValueOnce([{ ...confirmedFuture, status: 'cancelled' }, cancelledBooking]);
    vi.mocked(bookingsApi.cancelBooking).mockResolvedValue({
      ...confirmedFuture,
      status: 'cancelled',
    });

    render(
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
          <MyBookingsPage />
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Future Tech Conf')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Show')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);

    await waitFor(() => {
      expect(bookingsApi.cancelBooking).toHaveBeenCalledWith('jwt-token', 'b1');
    });
  });
});

