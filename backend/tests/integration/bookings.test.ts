import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { createTestUser } from '../helpers/testAuth';

describe('Bookings & Cancellation API (Integration)', () => {
  let currentTime = new Date('2027-01-01T10:00:00.000Z');
  const app = createApp({ clock: { now: () => currentTime } });

  async function seedEvent(
    overrides?: Partial<{
      eventCode: string;
      dateTime: Date;
      ticketPrice: number;
      seatsAvailable: number;
    }>,
  ) {
    return prisma.event.create({
      data: {
        eventCode:
          overrides?.eventCode ?? `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        name: 'Symphony Live',
        venue: 'Grand Opera House',
        category: 'concert',
        dateTime: overrides?.dateTime ?? new Date('2027-06-10T19:00:00.000Z'),
        ticketPrice: overrides?.ticketPrice ?? 49.99,
        seatsAvailable: overrides?.seatsAvailable ?? 10,
      },
    });
  }

  describe('POST /api/events/:id/book', () => {
    it('requires authentication', async () => {
      const event = await seedEvent();
      const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 2 });
      expect(res.status).toBe(401);
    });

    it('books tickets atomically, decrements seats, and snapshots totalPrice', async () => {
      currentTime = new Date('2027-01-01T10:00:00.000Z');
      const { user, token } = await createTestUser();
      const admin = await createTestUser({ role: 'ADMIN' });
      const event = await seedEvent({ ticketPrice: 49.99, seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        userId: user.id,
        eventId: event.id,
        tickets: 3,
        totalPrice: 149.97,
        status: 'confirmed',
      });
      expect(bookRes.body.booking.bookedAt).toBeDefined();

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);

      // Admin changes ticket price later; existing booking totalPrice must stay 149.97
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ ticketPrice: 100 });

      const meRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${token}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.bookings[0].totalPrice).toBe(149.97);
    });

    it('rejects invalid ticket counts (0, negative, decimal) without altering seats', async () => {
      currentTime = new Date('2027-01-01T10:00:00.000Z');
      const { token } = await createTestUser();
      const event = await seedEvent({ seatsAvailable: 10 });

      for (const badTickets of [0, -2, 1.5, 'abc']) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: badTickets });
        expect(res.status).toBe(400);
      }

      const unchanged = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchanged?.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than available seats without altering seats', async () => {
      currentTime = new Date('2027-01-01T10:00:00.000Z');
      const { token } = await createTestUser();
      const event = await seedEvent({ seatsAvailable: 4 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 5 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');

      const unchanged = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchanged?.seatsAvailable).toBe(4);
    });

    it('rejects booking a past event', async () => {
      currentTime = new Date('2027-01-01T10:00:00.000Z');
      const { token } = await createTestUser();
      const pastEvent = await seedEvent({
        dateTime: new Date('2026-12-31T23:00:00.000Z'),
        seatsAvailable: 10,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });

    it('prevents overselling under concurrent booking requests', async () => {
      currentTime = new Date('2027-01-01T10:00:00.000Z');
      const user1 = await createTestUser();
      const user2 = await createTestUser();
      const event = await seedEvent({ seatsAvailable: 4 });

      const [r1, r2] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${user1.token}`)
          .send({ tickets: 3 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${user2.token}`)
          .send({ tickets: 3 }),
      ]);

      const statuses = [r1.status, r2.status].sort((a, b) => a - b);
      expect(statuses).toEqual([201, 409]);

      const finalEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(finalEvent?.seatsAvailable).toBe(1);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the logged-in user bookings', async () => {
      currentTime = new Date('2027-01-01T10:00:00.000Z');
      const user1 = await createTestUser();
      const user2 = await createTestUser();
      const event = await seedEvent({ seatsAvailable: 20 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1.token}`)
        .send({ tickets: 2 });
      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user2.token}`)
        .send({ tickets: 4 });

      const res1 = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1.token}`);

      expect(res1.status).toBe(200);
      expect(res1.body.bookings).toHaveLength(1);
      expect(res1.body.bookings[0].tickets).toBe(2);
      expect(res1.body.bookings[0].event.eventCode).toBe(event.eventCode);
    });

    it('cancels booking for owner, restores seats, and rejects double cancellation', async () => {
      currentTime = new Date('2027-01-01T10:00:00.000Z');
      const user1 = await createTestUser();
      const event = await seedEvent({ seatsAvailable: 10 });

      const booked = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1.token}`)
        .send({ tickets: 4 });
      const bookingId = booked.body.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1.token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      const afterCancelEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(afterCancelEvent?.seatsAvailable).toBe(10);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1.token}`);

      expect(secondCancel.status).toBe(409);
      expect(secondCancel.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');

      const afterSecondEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(afterSecondEvent?.seatsAvailable).toBe(10);
    });

    it('forbids cancelling another user booking (even by ADMIN)', async () => {
      currentTime = new Date('2027-01-01T10:00:00.000Z');
      const owner = await createTestUser({ role: 'USER' });
      const otherAdmin = await createTestUser({ role: 'ADMIN' });
      const event = await seedEvent({ seatsAvailable: 10 });

      const booked = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 2 });

      const res = await request(app)
        .post(`/api/bookings/${booked.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${otherAdmin.token}`);

      expect(res.status).toBe(403);
      const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(8);
    });

    it('rejects cancelling a booking after the event has started', async () => {
      currentTime = new Date('2027-01-01T10:00:00.000Z');
      const owner = await createTestUser();
      const event = await seedEvent({
        dateTime: new Date('2027-02-01T18:00:00.000Z'),
        seatsAvailable: 10,
      });

      const booked = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 2 });

      // Advance clock past event start time
      currentTime = new Date('2027-02-01T18:01:00.000Z');

      const res = await request(app)
        .post(`/api/bookings/${booked.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });

    it('prevents deleting an event once bookings exist (409 Conflict)', async () => {
      currentTime = new Date('2027-01-01T10:00:00.000Z');
      const admin = await createTestUser({ role: 'ADMIN' });
      const user = await createTestUser({ role: 'USER' });
      const event = await seedEvent({ seatsAvailable: 10 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets: 1 });

      const delRes = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin.token}`);

      expect(delRes.status).toBe(409);
      expect(delRes.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    });
  });
});
