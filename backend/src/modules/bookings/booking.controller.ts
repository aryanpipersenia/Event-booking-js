import { NextFunction, Request, Response } from 'express';
import { getAuthenticatedUser, getRequiredParam } from '../../utils/http';
import { BookingService } from './booking.service';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const currentUser = getAuthenticatedUser(req);
      const eventId = getRequiredParam(req, 'id');
      const booking = await this.bookingService.bookTickets(
        currentUser.id,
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
      const currentUser = getAuthenticatedUser(req);
      const bookings = await this.bookingService.getMyBookings(currentUser.id);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const currentUser = getAuthenticatedUser(req);
      const bookingId = getRequiredParam(req, 'id');
      const booking = await this.bookingService.cancelBooking(currentUser.id, bookingId);
      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  };
}
