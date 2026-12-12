import { Booking, Event, Prisma, PrismaClient } from '@prisma/client';
import { AppError, ConflictError, ForbiddenError, NotFoundError } from '../../errors/AppError';

export type BookingWithEvent = Booking & {
  event: Pick<
    Event,
    | 'id'
    | 'eventCode'
    | 'name'
    | 'venue'
    | 'category'
    | 'dateTime'
    | 'ticketPrice'
    | 'seatsAvailable'
  >;
};

export interface BookingRepository {
  bookTicketsTransaction(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
  ): Promise<BookingWithEvent>;
  findByUserId(userId: string): Promise<BookingWithEvent[]>;
  cancelBookingTransaction(userId: string, bookingId: string, now: Date): Promise<BookingWithEvent>;
}

const EVENT_SUMMARY_SELECT = {
  id: true,
  eventCode: true,
  name: true,
  venue: true,
  category: true,
  dateTime: true,
  ticketPrice: true,
  seatsAvailable: true,
} as const;

async function withWriteRetry<T>(operation: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await operation();
    } catch (error) {
      attempt += 1;
      const isTransientLock =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2034' || error.message.includes('SQLITE_BUSY'));
      if (!isTransientLock || attempt >= maxAttempts) {
        throw error;
      }
    }
  }
}

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async bookTicketsTransaction(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
  ): Promise<BookingWithEvent> {
    return withWriteRetry(() =>
      this.prisma.$transaction(async (tx) => {
        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event) {
          throw new NotFoundError('Event not found');
        }

        if (event.dateTime <= now) {
          throw new AppError(
            400,
            'EVENT_ALREADY_STARTED',
            'Cannot book tickets for an event that has already started or passed',
          );
        }

        // Atomic conditional decrement guarantees seatsAvailable never goes negative under concurrency.
        const updated = await tx.event.updateMany({
          where: {
            id: eventId,
            seatsAvailable: { gte: tickets },
          },
          data: {
            seatsAvailable: { decrement: tickets },
          },
        });

        if (updated.count === 0) {
          throw new ConflictError(
            'INSUFFICIENT_SEATS',
            `Only ${event.seatsAvailable} seat(s) available for this event`,
          );
        }

        const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));
        return tx.booking.create({
          data: {
            userId,
            eventId,
            tickets,
            totalPrice,
            status: 'confirmed',
            bookedAt: now,
          },
          include: {
            event: { select: EVENT_SUMMARY_SELECT },
          },
        });
      }),
    );
  }

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    return this.prisma.booking.findMany({
      where: { userId },
      include: {
        event: { select: EVENT_SUMMARY_SELECT },
      },
      orderBy: { bookedAt: 'desc' },
    });
  }

  async cancelBookingTransaction(
    userId: string,
    bookingId: string,
    now: Date,
  ): Promise<BookingWithEvent> {
    return withWriteRetry(() =>
      this.prisma.$transaction(async (tx) => {
        const booking = await tx.booking.findUnique({
          where: { id: bookingId },
          include: { event: true },
        });

        if (!booking) {
          throw new NotFoundError('Booking not found');
        }

        if (booking.userId !== userId) {
          throw new ForbiddenError('Only the user who made this booking can cancel it');
        }

        if (booking.status === 'cancelled') {
          throw new ConflictError(
            'BOOKING_ALREADY_CANCELLED',
            'This booking has already been cancelled',
          );
        }

        if (booking.event.dateTime <= now) {
          throw new AppError(
            400,
            'EVENT_ALREADY_STARTED',
            'Cannot cancel a booking after the event has started',
          );
        }

        // Guard against concurrent double cancellation.
        const updatedBooking = await tx.booking.updateMany({
          where: {
            id: bookingId,
            status: 'confirmed',
          },
          data: { status: 'cancelled' },
        });

        if (updatedBooking.count === 0) {
          throw new ConflictError(
            'BOOKING_ALREADY_CANCELLED',
            'This booking has already been cancelled',
          );
        }

        await tx.event.update({
          where: { id: booking.eventId },
          data: {
            seatsAvailable: { increment: booking.tickets },
          },
        });

        const refreshed = await tx.booking.findUniqueOrThrow({
          where: { id: bookingId },
          include: {
            event: { select: EVENT_SUMMARY_SELECT },
          },
        });

        return refreshed;
      }),
    );
  }
}
