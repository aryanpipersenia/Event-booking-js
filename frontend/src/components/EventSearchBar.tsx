import { FormEvent, useState } from 'react';
import { EVENT_CATEGORIES } from '../lib/format';
import { fieldClass, primaryButtonClass, secondaryButtonClass } from '../lib/styles';
import { EventSearchFilters } from '../types';

interface EventSearchBarProps {
  onSearch: (filters: EventSearchFilters) => void;
  onReset: () => void;
}

const EMPTY = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function EventSearchBar({ onSearch, onReset }: EventSearchBarProps) {
  const [values, setValues] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);

  function update(field: keyof typeof EMPTY, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const minPrice = values.minPrice.trim();
    const maxPrice = values.maxPrice.trim();
    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
      setError('Min price cannot be greater than max price');
      return;
    }
    if (values.startDate && values.endDate && values.startDate > values.endDate) {
      setError('Start date cannot be after end date');
      return;
    }

    setError(null);
    const filters: EventSearchFilters = {};
    if (values.name.trim()) filters.name = values.name.trim();
    if (values.venue.trim()) filters.venue = values.venue.trim();
    if (values.category) filters.category = values.category;
    if (values.startDate) filters.startDate = values.startDate;
    if (values.endDate) filters.endDate = values.endDate;
    if (minPrice) filters.minPrice = minPrice;
    if (maxPrice) filters.maxPrice = maxPrice;
    onSearch(filters);
  }

  function handleReset() {
    setValues(EMPTY);
    setError(null);
    onReset();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-[#e4dccf] bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-sm font-medium text-stone-700">
          Event name
          <input
            className={`${fieldClass} mt-1`}
            value={values.name}
            onChange={(event) => update('name', event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Venue
          <input
            className={`${fieldClass} mt-1`}
            value={values.venue}
            onChange={(event) => update('venue', event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Category
          <select
            className={`${fieldClass} mt-1`}
            value={values.category}
            onChange={(event) => update('category', event.target.value)}
          >
            <option value="">Any category</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Start date
          <input
            type="date"
            className={`${fieldClass} mt-1`}
            value={values.startDate}
            onChange={(event) => update('startDate', event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-stone-700">
          End date
          <input
            type="date"
            className={`${fieldClass} mt-1`}
            value={values.endDate}
            onChange={(event) => update('endDate', event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Min price
          <input
            type="number"
            min="0"
            step="0.01"
            className={`${fieldClass} mt-1`}
            value={values.minPrice}
            onChange={(event) => update('minPrice', event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Max price
          <input
            type="number"
            min="0"
            step="0.01"
            className={`${fieldClass} mt-1`}
            value={values.maxPrice}
            onChange={(event) => update('maxPrice', event.target.value)}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-[#8d2f2f]">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="submit" className={primaryButtonClass}>
          Search
        </button>
        <button type="button" className={secondaryButtonClass} onClick={handleReset}>
          Clear filters
        </button>
      </div>
    </form>
  );
}
