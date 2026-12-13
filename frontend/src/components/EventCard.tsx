import { EventItem } from '../types';
import { formatCategory, formatEventDate, formatMoney } from '../lib/format';
import { primaryButtonClass } from '../lib/styles';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  now?: Date;
}

export function EventCard({ event, onBook, now = new Date() }: EventCardProps) {
  const started = new Date(event.dateTime).getTime() <= now.getTime();
  const soldOut = event.seatsAvailable <= 0;
  const unavailable = started || soldOut;
  const buttonLabel = started ? 'Started' : soldOut ? 'Sold out' : 'Book';

  return (
    <article className="flex h-full flex-col rounded-3xl border border-[#e4dccf] bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-3">
        <p className="rounded-full bg-[#f3ead8] px-2.5 py-1 font-mono text-xs tracking-wide text-[#7a4e12]">
          {event.eventCode}
        </p>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#1e4d3a]">
          {formatCategory(event.category)}
        </p>
      </div>
      <h2 className="font-serif text-2xl leading-tight text-[#1f1a14]">{event.name}</h2>
      <p className="mt-2 text-sm text-stone-600">{event.venue}</p>
      <p className="mt-1 text-sm text-stone-600">{formatEventDate(event.dateTime)}</p>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p className="font-serif text-xl text-[#1f1a14]">{formatMoney(event.ticketPrice)}</p>
          <p className="text-sm text-stone-600">
            {event.seatsAvailable} {event.seatsAvailable === 1 ? 'seat' : 'seats'} available
          </p>
        </div>
        <button
          type="button"
          className={primaryButtonClass}
          disabled={unavailable}
          onClick={() => onBook(event)}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
