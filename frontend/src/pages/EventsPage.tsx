import { useEffect, useState } from 'react';
import { bookEventTickets } from '../api/bookings';
import { fetchUpcomingEvents, searchEvents } from '../api/events';
import { BookTicketsModal } from '../components/BookTicketsModal';
import { EventCard } from '../components/EventCard';
import { EventSearchBar } from '../components/EventSearchBar';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/format';
import { EventItem, EventSearchFilters } from '../types';

export function EventsPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchFilters | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  useEffect(() => {
    if (!token) return;
    let ignore = false;
    setLoading(true);
    setError(null);
    const request =
      filters && Object.keys(filters).length > 0
        ? searchEvents(token, filters)
        : fetchUpcomingEvents(token);

    request
      .then((nextEvents) => {
        if (!ignore) setEvents(nextEvents);
      })
      .catch((loadError: unknown) => {
        if (!ignore) setError(getErrorMessage(loadError, 'Unable to load events'));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [token, filters, refreshKey]);

  async function handleConfirm(tickets: number) {
    if (!token || !selectedEvent) {
      throw new Error('Sign in before booking tickets');
    }
    await bookEventTickets(token, selectedEvent.id, tickets);
    setSuccess(
      `Booking confirmed for ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}.`,
    );
    setSelectedEvent(null);
    setRefreshKey((key) => key + 1);
  }

  return (
    <section>
      <div className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#7a4e12]">Upcoming</p>
        <h1 className="mt-1 font-serif text-4xl text-[#1f1a14]">Events</h1>
        <p className="mt-2 max-w-2xl text-sm text-stone-600">
          Browse shows that have not started yet. Sold-out and started events stay visible in search,
          but booking is closed.
        </p>
      </div>

      <EventSearchBar
        onSearch={(nextFilters) => {
          setSuccess(null);
          setFilters(Object.keys(nextFilters).length > 0 ? nextFilters : null);
        }}
        onReset={() => {
          setSuccess(null);
          setFilters(null);
        }}
      />

      {success && (
        <p role="status" className="mt-4 rounded-2xl bg-[#e7f0ea] px-4 py-3 text-sm text-[#1e4d3a]">
          {success}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-[#fdecec] px-4 py-3 text-sm text-[#8d2f2f]">
          {error}
        </p>
      )}

      {loading && events.length === 0 ? (
        <p className="mt-8 text-sm text-stone-600">Loading events…</p>
      ) : events.length === 0 ? (
        <p className="mt-8 rounded-3xl border border-dashed border-[#d9d0c3] px-4 py-10 text-center text-sm text-stone-600">
          No upcoming events match these filters.
        </p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookTicketsModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleConfirm}
        />
      )}
    </section>
  );
}
