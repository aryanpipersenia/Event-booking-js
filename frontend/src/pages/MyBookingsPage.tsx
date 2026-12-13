import { useEffect, useState } from 'react';
import { cancelBooking, fetchMyBookings } from '../api/bookings';
import { useAuth } from '../context/AuthContext';
import { formatEventDate, formatMoney, getErrorMessage } from '../lib/format';
import { dangerButtonClass } from '../lib/styles';
import { BookingItem } from '../types';

function canCancel(booking: BookingItem, now = new Date()): boolean {
  return booking.status === 'confirmed' && new Date(booking.event.dateTime).getTime() > now.getTime();
}

export function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let ignore = false;
    setLoading(true);
    setError(null);
    fetchMyBookings(token)
      .then((nextBookings) => {
        if (!ignore) setBookings(nextBookings);
      })
      .catch((loadError: unknown) => {
        if (!ignore) setError(getErrorMessage(loadError, 'Unable to load bookings'));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [token, refreshKey]);

  async function handleCancel(bookingId: string) {
    if (!token) return;
    setPendingId(bookingId);
    setError(null);
    try {
      await cancelBooking(token, bookingId);
      setRefreshKey((key) => key + 1);
    } catch (cancelError) {
      setError(getErrorMessage(cancelError, 'Unable to cancel booking'));
    } finally {
      setPendingId(null);
    }
  }

  return (
    <section>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#7a4e12]">Tickets</p>
      <h1 className="mt-1 font-serif text-4xl text-[#1f1a14]">My bookings</h1>
      <p className="mt-2 text-sm text-stone-600">
        Confirmed bookings can be cancelled until the event starts. Seats are returned when you cancel.
      </p>

      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-[#fdecec] px-4 py-3 text-sm text-[#8d2f2f]">
          {error}
        </p>
      )}

      {loading ? (
        <p className="mt-8 text-sm text-stone-600">Loading bookings…</p>
      ) : bookings.length === 0 ? (
        <p className="mt-8 rounded-3xl border border-dashed border-[#d9d0c3] px-4 py-10 text-center text-sm text-stone-600">
          You have no bookings yet.
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {bookings.map((booking) => {
            const cancellable = canCancel(booking);
            return (
              <li
                key={booking.id}
                className="rounded-3xl border border-[#e4dccf] bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-[#7a4e12]">{booking.event.eventCode}</p>
                    <h2 className="font-serif text-2xl text-[#1f1a14]">{booking.event.name}</h2>
                    <p className="mt-1 text-sm text-stone-600">
                      {booking.event.venue} · {formatEventDate(booking.event.dateTime)}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
                      booking.status === 'confirmed'
                        ? 'bg-[#e7f0ea] text-[#1e4d3a]'
                        : 'bg-stone-200 text-stone-700'
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>
                <dl className="mt-4 grid gap-2 text-sm text-stone-700 sm:grid-cols-3">
                  <div>
                    <dt className="text-stone-500">Tickets</dt>
                    <dd>{booking.tickets}</dd>
                  </div>
                  <div>
                    <dt className="text-stone-500">Total</dt>
                    <dd>{formatMoney(booking.totalPrice)}</dd>
                  </div>
                  <div>
                    <dt className="text-stone-500">Booked</dt>
                    <dd>{formatEventDate(booking.bookedAt)}</dd>
                  </div>
                </dl>
                {cancellable ? (
                  <button
                    type="button"
                    className={`${dangerButtonClass} mt-4`}
                    disabled={pendingId === booking.id}
                    onClick={() => handleCancel(booking.id)}
                  >
                    {pendingId === booking.id ? 'Cancelling…' : 'Cancel booking'}
                  </button>
                ) : (
                  <p className="mt-4 text-sm text-stone-500">
                    {booking.status === 'cancelled'
                      ? 'This booking has already been cancelled.'
                      : 'This event has started, so the booking can no longer be cancelled.'}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
