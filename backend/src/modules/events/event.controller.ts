import { NextFunction, Request, Response } from 'express';
import { getRequiredParam } from '../../utils/http';
import { searchEventsQuerySchema } from './event.schemas';
import { EventService } from './event.service';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await this.eventService.createEvent(req.body);
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  };

  listUpcoming = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const events = await this.eventService.listUpcomingEvents();
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters = searchEventsQuerySchema.parse(req.query);
      const events = await this.eventService.searchEvents(filters);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const eventId = getRequiredParam(req, 'id');
      const event = await this.eventService.updateEvent(eventId, req.body);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const eventId = getRequiredParam(req, 'id');
      await this.eventService.deleteEvent(eventId);
      res.status(200).json({ message: 'Event deleted successfully', id: eventId });
    } catch (error) {
      next(error);
    }
  };

  addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const eventId = getRequiredParam(req, 'id');
      const event = await this.eventService.addSeats(eventId, req.body.seats);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };
}
