import { Event, Prisma, PrismaClient } from '@prisma/client';
import { CreateEventInput, SearchEventsFilters, UpdateEventInput } from './event.schemas';

export interface EventRepository {
  findById(id: string): Promise<Event | null>;
  findByEventCode(eventCode: string): Promise<Event | null>;
  findUpcoming(now: Date): Promise<Event[]>;
  searchUpcoming(filters: SearchEventsFilters, now: Date): Promise<Event[]>;
  create(data: CreateEventInput): Promise<Event>;
  update(id: string, data: UpdateEventInput): Promise<Event>;
  delete(id: string): Promise<void>;
  addSeats(id: string, seats: number): Promise<Event>;
  hasBookings(id: string): Promise<boolean>;
}

export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Event | null> {
    return this.prisma.event.findUnique({ where: { id } });
  }

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return this.prisma.event.findUnique({ where: { eventCode } });
  }

  async findUpcoming(now: Date): Promise<Event[]> {
    return this.prisma.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: 'asc' },
    });
  }

  async searchUpcoming(filters: SearchEventsFilters, now: Date): Promise<Event[]> {
    const dateFilter: Prisma.DateTimeFilter = { gt: now };
    if (filters.startDate && filters.startDate > now) {
      dateFilter.gte = filters.startDate;
    }
    if (filters.endDate) {
      dateFilter.lte = filters.endDate;
    }

    const priceFilter: Prisma.FloatFilter = {};
    if (filters.minPrice !== undefined) {
      priceFilter.gte = filters.minPrice;
    }
    if (filters.maxPrice !== undefined) {
      priceFilter.lte = filters.maxPrice;
    }

    const where: Prisma.EventWhereInput = {
      dateTime: dateFilter,
      ...(filters.name ? { name: { contains: filters.name } } : {}),
      ...(filters.venue ? { venue: { contains: filters.venue } } : {}),
      ...(filters.category ? { category: { contains: filters.category.toLowerCase() } } : {}),
      ...(Object.keys(priceFilter).length > 0 ? { ticketPrice: priceFilter } : {}),
    };

    return this.prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });
  }

  async create(data: CreateEventInput): Promise<Event> {
    return this.prisma.event.create({ data });
  }

  async update(id: string, data: UpdateEventInput): Promise<Event> {
    return this.prisma.event.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.event.delete({ where: { id } });
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    return this.prisma.event.update({
      where: { id },
      data: {
        seatsAvailable: { increment: seats },
      },
    });
  }

  async hasBookings(id: string): Promise<boolean> {
    const count = await this.prisma.booking.count({ where: { eventId: id } });
    return count > 0;
  }
}

