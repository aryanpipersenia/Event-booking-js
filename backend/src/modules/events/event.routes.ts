import { Router } from 'express';
import { Clock } from '../../config/clock';
import { prisma } from '../../config/prisma';
import { authenticate, authorizeRole } from '../../middleware/authenticate';
import { validateBody } from '../../middleware/validateRequest';
import { EventController } from './event.controller';
import { PrismaEventRepository } from './event.repository';
import { addSeatsSchema, createEventSchema, updateEventSchema } from './event.schemas';
import { EventService } from './event.service';
import { createBookingController } from '../bookings/booking.routes';
import { bookTicketsSchema } from '../bookings/booking.schemas';

export function createEventsRouter(clock: Clock): Router {
  const eventRepository = new PrismaEventRepository(prisma);
  const eventService = new EventService(eventRepository, clock);
  const controller = new EventController(eventService);
  const bookingController = createBookingController(clock);

  const router = Router();
  router.use(authenticate);

  // Register static '/search' route before parameterized '/:id' routes.
  router.get('/search', controller.search);
  router.get('/', controller.listUpcoming);
  router.post('/', authorizeRole('ADMIN'), validateBody(createEventSchema), controller.create);
  router.put('/:id', authorizeRole('ADMIN'), validateBody(updateEventSchema), controller.update);
  router.delete('/:id', authorizeRole('ADMIN'), controller.remove);
  router.post('/:id/book', validateBody(bookTicketsSchema), bookingController.book);
  router.post(
    '/:id/add-seats',
    authorizeRole('ADMIN'),
    validateBody(addSeatsSchema),
    controller.addSeats,
  );

  return router;
}

