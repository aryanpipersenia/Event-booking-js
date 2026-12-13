import { FormEvent, useState } from 'react';
import { getErrorMessage } from '../lib/format';
import { fieldClass, primaryButtonClass } from '../lib/styles';
import { EventItem } from '../types';
import { Modal } from './Modal';

interface BookTicketsModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (tickets: number) => Promise<void>;
}

export function BookTicketsModal({ event, onClose, onConfirm }: BookTicketsModalProps) {
  const [tickets, setTickets] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(formEvent: FormEvent) {
    formEvent.preventDefault();
    const count = Number(tickets);
    if (!Number.isInteger(count) || count < 1) {
      setError('Enter a whole number of at least 1 ticket');
      return;
    }
    if (count > event.seatsAvailable) {
      setError(`Only ${event.seatsAvailable} seats are available`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(count);
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Unable to complete booking'));
      setSubmitting(false);
    }
  }

  return (
    <Modal title={`Book ${event.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-stone-600">
          {event.seatsAvailable} seats left at this event.
        </p>
        <label className="block text-sm font-medium text-stone-700">
          Number of tickets
          <input
            type="number"
            min={1}
            max={event.seatsAvailable}
            step={1}
            value={tickets}
            onChange={(inputEvent) => setTickets(inputEvent.target.value)}
            className={`${fieldClass} mt-1`}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-[#8d2f2f]">
            {error}
          </p>
        )}
        <button type="submit" className={primaryButtonClass} disabled={submitting}>
          {submitting ? 'Booking…' : 'Confirm booking'}
        </button>
      </form>
    </Modal>
  );
}
