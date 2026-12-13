import { EventItem, EventSearchFilters } from '../types';
import { apiRequest } from './client';

export interface EventWritePayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

function normalizeEvent(event: EventItem): EventItem {
  return {
    ...event,
    dateTime: new Date(event.dateTime).toISOString(),
    ticketPrice: Number(event.ticketPrice),
    seatsAvailable: Number(event.seatsAvailable),
  };
}

export async function fetchUpcomingEvents(token: string): Promise<EventItem[]> {
  const data = await apiRequest<{ events: EventItem[] }>('/events', { token });
  return data.events.map(normalizeEvent);
}

export async function searchEvents(
  token: string,
  filters: EventSearchFilters,
): Promise<EventItem[]> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') params.set(key, value);
  }
  const query = params.toString();
  const data = await apiRequest<{ events: EventItem[] }>(
    `/events/search${query ? `?${query}` : ''}`,
    { token },
  );
  return data.events.map(normalizeEvent);
}

export async function createEvent(token: string, payload: EventWritePayload): Promise<EventItem> {
  const data = await apiRequest<{ event: EventItem }>('/events', {
    method: 'POST',
    token,
    body: payload,
  });
  return normalizeEvent(data.event);
}

export async function updateEvent(
  token: string,
  eventId: string,
  payload: EventWritePayload,
): Promise<EventItem> {
  const data = await apiRequest<{ event: EventItem }>(`/events/${eventId}`, {
    method: 'PUT',
    token,
    body: payload,
  });
  return normalizeEvent(data.event);
}

export async function deleteEvent(token: string, eventId: string): Promise<void> {
  await apiRequest(`/events/${eventId}`, { method: 'DELETE', token });
}

export async function addEventSeats(
  token: string,
  eventId: string,
  seats: number,
): Promise<EventItem> {
  const data = await apiRequest<{ event: EventItem }>(`/events/${eventId}/add-seats`, {
    method: 'POST',
    token,
    body: { seats },
  });
  return normalizeEvent(data.event);
}
