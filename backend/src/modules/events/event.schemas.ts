import { z } from 'zod';

const optionalNonEmptyString = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
  z.string().trim().optional(),
);

const optionalNumberQuery = z.preprocess(
  (val) => (val === '' || val === undefined || val === null ? undefined : val),
  z.coerce.number().min(0, 'Price filter must be non-negative').optional(),
);

const optionalDateQuery = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
  z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid date format')
    .transform((val) => new Date(val))
    .optional(),
);

const isoDateField = z
  .string()
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid event date and time')
  .transform((val) => new Date(val));

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(2, 'Event code is required').max(40).toUpperCase(),
  name: z.string().trim().min(2, 'Event name is required').max(150),
  venue: z.string().trim().min(2, 'Venue is required').max(150),
  category: z.string().trim().min(2, 'Category is required').max(60).toLowerCase(),
  dateTime: isoDateField,
  ticketPrice: z.coerce
    .number()
    .min(0, 'Ticket price cannot be negative')
    .transform((val) => Number(val.toFixed(2))),
  seatsAvailable: z.coerce
    .number()
    .int('Seats available must be a whole number')
    .min(0, 'Seats available cannot be negative'),
});

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(2).max(40).toUpperCase().optional(),
    name: z.string().trim().min(2).max(150).optional(),
    venue: z.string().trim().min(2).max(150).optional(),
    category: z.string().trim().min(2).max(60).toLowerCase().optional(),
    dateTime: isoDateField.optional(),
    ticketPrice: z.coerce
      .number()
      .min(0)
      .transform((val) => Number(val.toFixed(2)))
      .optional(),
    seatsAvailable: z.coerce.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const addSeatsSchema = z.object({
  seats: z.coerce
    .number()
    .int('Seats must be a whole number')
    .min(1, 'Seats to add must be at least 1'),
});

export const searchEventsQuerySchema = z.object({
  name: optionalNonEmptyString,
  venue: optionalNonEmptyString,
  category: optionalNonEmptyString,
  startDate: optionalDateQuery,
  endDate: optionalDateQuery,
  minPrice: optionalNumberQuery,
  maxPrice: optionalNumberQuery,
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
export type SearchEventsFilters = z.infer<typeof searchEventsQuerySchema>;

