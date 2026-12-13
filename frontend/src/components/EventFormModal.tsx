import { FormEvent, useMemo, useState } from 'react';
import { EventWritePayload } from '../api/events';
import {
  EVENT_CATEGORIES,
  defaultEventDateTimeLocal,
  fromDateTimeLocalInput,
  getErrorMessage,
  toDateTimeLocalInput,
} from '../lib/format';
import { fieldClass, primaryButtonClass } from '../lib/styles';
import { EventItem } from '../types';
import { Modal } from './Modal';

interface EventFormModalProps {
  event?: EventItem | null;
  onClose: () => void;
  onSubmit: (payload: EventWritePayload) => Promise<void>;
}

export function EventFormModal({ event, onClose, onSubmit }: EventFormModalProps) {
  const [eventCode, setEventCode] = useState(event?.eventCode ?? '');
  const [name, setName] = useState(event?.name ?? '');
  const [venue, setVenue] = useState(event?.venue ?? '');
  const [category, setCategory] = useState(event?.category ?? 'concert');
  const [dateTime, setDateTime] = useState(
    event ? toDateTimeLocalInput(event.dateTime) : defaultEventDateTimeLocal(),
  );
  const [ticketPrice, setTicketPrice] = useState(
    event ? String(event.ticketPrice) : '25',
  );
  const [seatsAvailable, setSeatsAvailable] = useState(
    event ? String(event.seatsAvailable) : '100',
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const categories = useMemo(() => {
    const known: string[] = [...EVENT_CATEGORIES];
    if (category && !known.includes(category)) known.push(category);
    return known;
  }, [category]);

  async function handleSubmit(formEvent: FormEvent) {
    formEvent.preventDefault();
    const price = Number(ticketPrice);
    const seats = Number(seatsAvailable);
    const when = new Date(dateTime);

    if (eventCode.trim().length < 2) {
      setError('Event code must be at least 2 characters');
      return;
    }
    if (name.trim().length < 2 || venue.trim().length < 2) {
      setError('Name and venue must be at least 2 characters');
      return;
    }
    if (!category.trim()) {
      setError('Choose a category');
      return;
    }
    if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) {
      setError('Event date and time must be in the future');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setError('Ticket price cannot be negative');
      return;
    }
    if (!Number.isInteger(seats) || seats < 0) {
      setError('Seats available must be a whole number of 0 or more');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        eventCode: eventCode.trim(),
        name: name.trim(),
        venue: venue.trim(),
        category: category.trim().toLowerCase(),
        dateTime: fromDateTimeLocalInput(dateTime),
        ticketPrice: Number(price.toFixed(2)),
        seatsAvailable: seats,
      });
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Unable to save event'));
      setSubmitting(false);
    }
  }

  return (
    <Modal title={event ? 'Edit event' : 'Create event'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2" noValidate>
        <label className="block text-sm font-medium text-stone-700">
          Event code
          <input className={`${fieldClass} mt-1`} value={eventCode} onChange={(input) => setEventCode(input.target.value)} />
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Event name
          <input className={`${fieldClass} mt-1`} value={name} onChange={(input) => setName(input.target.value)} />
        </label>
        <label className="block text-sm font-medium text-stone-700 sm:col-span-2">
          Venue
          <input className={`${fieldClass} mt-1`} value={venue} onChange={(input) => setVenue(input.target.value)} />
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Category
          <select className={`${fieldClass} mt-1`} value={category} onChange={(input) => setCategory(input.target.value)}>
            {categories.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Date and time
          <input
            type="datetime-local"
            className={`${fieldClass} mt-1`}
            value={dateTime}
            onChange={(input) => setDateTime(input.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Ticket price
          <input
            type="number"
            min="0"
            step="0.01"
            className={`${fieldClass} mt-1`}
            value={ticketPrice}
            onChange={(input) => setTicketPrice(input.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Seats available
          <input
            type="number"
            min="0"
            step="1"
            className={`${fieldClass} mt-1`}
            value={seatsAvailable}
            onChange={(input) => setSeatsAvailable(input.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-[#8d2f2f] sm:col-span-2">
            {error}
          </p>
        )}
        <div className="sm:col-span-2">
          <button type="submit" className={primaryButtonClass} disabled={submitting}>
            {submitting ? 'Saving…' : 'Save event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
