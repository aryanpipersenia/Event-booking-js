import { Event } from '@prisma/client';
import { Clock } from '../../config/clock';
import { ConflictError, NotFoundError, ValidationError } from '../../errors/AppError';
import { EventRepository } from './event.repository';
import { CreateEventInput, SearchEventsFilters, UpdateEventInput } from './event.schemas';

export class EventService {
  constructor(
    private readonly eventRepository: EventRepository,
    private readonly clock: Clock,
  ) {}

  async createEvent(input: CreateEventInput): Promise<Event> {
    if (input.dateTime <= this.clock.now()) {
      throw new ValidationError('Event date and time must be in the future');
    }

    const existing = await this.eventRepository.findByEventCode(input.eventCode);
    if (existing) {
      throw new ConflictError(
        'EVENT_CODE_ALREADY_EXISTS',
        `An event with code "${input.eventCode}" already exists`,
      );
    }

    return this.eventRepository.create(input);
  }

  async listUpcomingEvents(): Promise<Event[]> {
    return this.eventRepository.findUpcoming(this.clock.now());
  }

  async searchEvents(filters: SearchEventsFilters): Promise<Event[]> {
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new ValidationError('minPrice cannot be greater than maxPrice');
    }

    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      throw new ValidationError('startDate cannot be after endDate');
    }

    return this.eventRepository.searchUpcoming(filters, this.clock.now());
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (input.dateTime && input.dateTime <= this.clock.now()) {
      throw new ValidationError('Event date and time must be in the future');
    }

    if (input.eventCode) {
      const codeOwner = await this.eventRepository.findByEventCode(input.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(
          'EVENT_CODE_ALREADY_EXISTS',
          `An event with code "${input.eventCode}" already exists`,
        );
      }
    }

    return this.eventRepository.update(id, input);
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const hasBookings = await this.eventRepository.hasBookings(id);
    if (hasBookings) {
      throw new ConflictError(
        'EVENT_HAS_BOOKINGS',
        'Cannot delete an event that has existing booking records',
      );
    }

    await this.eventRepository.delete(id);
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (!Number.isInteger(seats) || seats < 1) {
      throw new ValidationError('Seats to add must be a whole number of at least 1');
    }

    return this.eventRepository.addSeats(id, seats);
  }
}

