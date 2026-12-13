import { FormEvent, useState } from 'react';
import { getErrorMessage } from '../lib/format';
import { fieldClass, primaryButtonClass } from '../lib/styles';
import { EventItem } from '../types';
import { Modal } from './Modal';

interface AddSeatsModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (seats: number) => Promise<void>;
}

export function AddSeatsModal({ event, onClose, onConfirm }: AddSeatsModalProps) {
  const [seats, setSeats] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(formEvent: FormEvent) {
    formEvent.preventDefault();
    const count = Number(seats);
    if (!Number.isInteger(count) || count < 1) {
      setError('Enter a whole number of seats to add');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(count);
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'Unable to add seats'));
      setSubmitting(false);
    }
  }

  return (
    <Modal title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-stone-600">{event.seatsAvailable} seats are currently available.</p>
        <label className="block text-sm font-medium text-stone-700">
          Seats to add
          <input
            type="number"
            min={1}
            step={1}
            value={seats}
            onChange={(input) => setSeats(input.target.value)}
            className={`${fieldClass} mt-1`}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-[#8d2f2f]">
            {error}
          </p>
        )}
        <button type="submit" className={primaryButtonClass} disabled={submitting}>
          {submitting ? 'Adding…' : 'Confirm add seats'}
        </button>
      </form>
    </Modal>
  );
}
