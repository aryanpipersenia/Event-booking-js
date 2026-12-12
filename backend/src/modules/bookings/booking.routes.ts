import { Router } from 'express';
import { Clock } from '../../config/clock';
import { prisma } from '../../config/prisma';
import { authenticate } from '../../middleware/authenticate';
import { BookingController } from './booking.controller';
import { PrismaBookingRepository } from './booking.repository';
import { BookingService } from './booking.service';

export function createBookingController(clock: Clock): BookingController {
  const bookingRepository = new PrismaBookingRepository(prisma);
  const bookingService = new BookingService(bookingRepository, clock);
  return new BookingController(bookingService);
}

export function createBookingsRouter(clock: Clock): Router {
  const controller = createBookingController(clock);
  const router = Router();

  router.use(authenticate);
  router.get('/me', controller.myBookings);
  router.post('/:id/cancel', controller.cancel);

  return router;
}

