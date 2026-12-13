import { BookingItem } from '../types';
import { apiRequest } from './client';

function normalizeBooking(booking: BookingItem): BookingItem {
  return {
    ...booking,
    tickets: Number(booking.tickets),
    totalPrice: Number(booking.totalPrice),
    bookedAt: new Date(booking.bookedAt).toISOString(),
    event: {
      ...booking.event,
      dateTime: new Date(booking.event.dateTime).toISOString(),
      ticketPrice: Number(booking.event.ticketPrice),
      seatsAvailable: Number(booking.event.seatsAvailable),
    },
  };
}

export async function bookEventTickets(
  token: string,
  eventId: string,
  tickets: number,
): Promise<BookingItem> {
  const data = await apiRequest<{ booking: BookingItem }>(`/events/${eventId}/book`, {
    method: 'POST',
    token,
    body: { tickets },
  });
  return normalizeBooking(data.booking);
}

export async function fetchMyBookings(token: string): Promise<BookingItem[]> {
  const data = await apiRequest<{ bookings: BookingItem[] }>('/bookings/me', { token });
  return data.bookings.map(normalizeBooking);
}

export async function cancelBooking(token: string, bookingId: string): Promise<BookingItem> {
  const data = await apiRequest<{ booking: BookingItem }>(`/bookings/${bookingId}/cancel`, {
    method: 'POST',
    token,
  });
  return normalizeBooking(data.booking);
}
