import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../../errors/AppError';
import { BookingService } from './booking.service';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const eventId = String(req.params.id);
      const booking = await this.bookingService.bookTickets(
        req.user.id,
        eventId,
        req.body.tickets,
      );
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  };

  myBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookings = await this.bookingService.getMyBookings(req.user.id);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookingId = String(req.params.id);
      const booking = await this.bookingService.cancelBooking(req.user.id, bookingId);
      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  };
}

