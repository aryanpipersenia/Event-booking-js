import { useEffect, useState } from 'react';
import { EventWritePayload, addEventSeats, createEvent, deleteEvent, fetchUpcomingEvents, updateEvent } from '../api/events';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { EventFormModal } from '../components/EventFormModal';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { formatCategory, formatEventDate, formatMoney, getErrorMessage } from '../lib/format';
import { dangerButtonClass, primaryButtonClass, secondaryButtonClass } from '../lib/styles';
import { EventItem } from '../types';

export function AdminEventsPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [formEvent, setFormEvent] = useState<EventItem | null | 'create'>(null);
  const [seatEvent, setSeatEvent] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!token) return;
    let ignore = false;
    setLoading(true);
    fetchUpcomingEvents(token)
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
  }, [token, refreshKey]);

  async function handleSave(payload: EventWritePayload) {
    if (!token) throw new Error('Sign in as an admin to manage events');
    if (formEvent && formEvent !== 'create') {
      await updateEvent(token, formEvent.id, payload);
      setNotice('Event updated.');
    } else {
      await createEvent(token, payload);
      setNotice('Event created.');
    }
    setFormEvent(null);
    setRefreshKey((key) => key + 1);
  }

  async function handleAddSeats(seats: number) {
    if (!token || !seatEvent) throw new Error('Choose an event before adding seats');
    await addEventSeats(token, seatEvent.id, seats);
    setNotice(`Added ${seats} seats to ${seatEvent.name}.`);
    setSeatEvent(null);
    setRefreshKey((key) => key + 1);
  }

  async function handleDelete() {
    if (!token || !deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteEvent(token, deleteTarget.id);
      setNotice('Event deleted.');
      setDeleteTarget(null);
      setRefreshKey((key) => key + 1);
    } catch (deleteError) {
      setError(getErrorMessage(deleteError, 'Unable to delete event'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#7a4e12]">Admin</p>
          <h1 className="mt-1 font-serif text-4xl text-[#1f1a14]">Manage events</h1>
        </div>
        <button type="button" className={primaryButtonClass} onClick={() => setFormEvent('create')}>
          Create event
        </button>
      </div>

      {notice && (
        <p role="status" className="mt-4 rounded-2xl bg-[#e7f0ea] px-4 py-3 text-sm text-[#1e4d3a]">
          {notice}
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
        <p className="mt-8 text-sm text-stone-600">No upcoming events yet.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {events.map((event) => (
            <li key={event.id} className="rounded-3xl border border-[#e4dccf] bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-[#7a4e12]">{event.eventCode}</p>
                  <h2 className="font-serif text-2xl text-[#1f1a14]">{event.name}</h2>
                  <p className="mt-1 text-sm text-stone-600">
                    {event.venue} · {formatCategory(event.category)} · {formatEventDate(event.dateTime)}
                  </p>
                  <p className="mt-1 text-sm text-stone-700">
                    {formatMoney(event.ticketPrice)} · {event.seatsAvailable} seats available
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={primaryButtonClass} onClick={() => setSeatEvent(event)}>
                    Add seats
                  </button>
                  <button type="button" className={secondaryButtonClass} onClick={() => setFormEvent(event)}>
                    Edit
                  </button>
                  <button type="button" className={dangerButtonClass} onClick={() => setDeleteTarget(event)}>
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {formEvent && (
        <EventFormModal
          event={formEvent === 'create' ? null : formEvent}
          onClose={() => setFormEvent(null)}
          onSubmit={handleSave}
        />
      )}
      {seatEvent && (
        <AddSeatsModal event={seatEvent} onClose={() => setSeatEvent(null)} onConfirm={handleAddSeats} />
      )}
      {deleteTarget && (
        <Modal title="Delete event" onClose={() => setDeleteTarget(null)}>
          <p className="text-sm text-stone-700">
            Delete {deleteTarget.name}? This is blocked if the event already has bookings.
          </p>
          <div className="mt-4 flex gap-2">
            <button type="button" className={dangerButtonClass} disabled={deleting} onClick={handleDelete}>
              {deleting ? 'Deleting…' : 'Confirm delete'}
            </button>
            <button type="button" className={secondaryButtonClass} onClick={() => setDeleteTarget(null)}>
              Keep event
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
