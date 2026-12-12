import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({
      required_error: 'Number of tickets is required',
      invalid_type_error: 'Tickets must be a whole number',
    })
    .int('Tickets must be a whole number')
    .min(1, 'Must book at least 1 ticket'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;

