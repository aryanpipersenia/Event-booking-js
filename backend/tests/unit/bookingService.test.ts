import { describe, it, expect, vi } from 'vitest';
import { BookingService } from '../../src/modules/bookings/booking.service';
import { ConflictError, ForbiddenError, ValidationError } from '../../src/errors/AppError';

const FIXED_NOW = new Date('2027-03-01T12:00:00.000Z');
const fixedClock = { now: () => FIXED_NOW };

function createMockBookingRepo() {
  return {
    bookTicketsTransaction: vi.fn(),
    findByUserId: vi.fn(),
    cancelBookingTransaction: vi.fn(),
  };
}

describe('BookingService (Unit)', () => {
  it('rejects non-integer or non-positive ticket counts without hitting repository', async () => {
    const repo = createMockBookingRepo();
    const service = new BookingService(repo, fixedClock);

    await expect(service.bookTickets('u1', 'e1', 0)).rejects.toThrow(ValidationError);
    await expect(service.bookTickets('u1', 'e1', -3)).rejects.toThrow(ValidationError);
    await expect(service.bookTickets('u1', 'e1', 1.5)).rejects.toThrow(ValidationError);
    expect(repo.bookTicketsTransaction).not.toHaveBeenCalled();
  });

  it('propagates ConflictError on insufficient seats or double cancellation', async () => {
    const repo = createMockBookingRepo();
    repo.cancelBookingTransaction.mockRejectedValue(
      new ConflictError('BOOKING_ALREADY_CANCELLED', 'Booking is already cancelled'),
    );
    const service = new BookingService(repo, fixedClock);

    await expect(service.cancelBooking('u1', 'b1')).rejects.toThrow(ConflictError);
  });

  it('propagates ForbiddenError when non-owner attempts cancellation', async () => {
    const repo = createMockBookingRepo();
    repo.cancelBookingTransaction.mockRejectedValue(
      new ForbiddenError('Only the user who made this booking can cancel it'),
    );
    const service = new BookingService(repo, fixedClock);

    await expect(service.cancelBooking('other-user', 'b1')).rejects.toThrow(ForbiddenError);
  });
});

