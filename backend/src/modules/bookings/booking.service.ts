import { Clock } from '../../config/clock';
import { ValidationError } from '../../errors/AppError';
import { BookingRepository, BookingWithEvent } from './booking.repository';

export class BookingService {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly clock: Clock,
  ) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
  ): Promise<BookingWithEvent> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError('Number of tickets must be a whole number of at least 1');
    }

    return this.bookingRepository.bookTicketsTransaction(
      userId,
      eventId,
      tickets,
      this.clock.now(),
    );
  }

  async getMyBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingRepository.findByUserId(userId);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingWithEvent> {
    return this.bookingRepository.cancelBookingTransaction(
      userId,
      bookingId,
      this.clock.now(),
    );
  }
}

