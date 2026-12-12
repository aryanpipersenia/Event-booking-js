/**
 * Abstraction over current time so date-sensitive business rules
 * (past events, cancellation deadlines) can be tested deterministically.
 */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};

