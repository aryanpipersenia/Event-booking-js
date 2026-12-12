import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { createTestUser } from '../helpers/testAuth';

describe('Events CRUD & Add Seats API (Integration)', () => {
  const fixedNow = new Date('2027-01-01T10:00:00.000Z');
  const app = createApp({ clock: { now: () => fixedNow } });

  const validEventPayload = {
    eventCode: 'ROCK-2027',
    name: 'Indie Rock Night',
    venue: 'Phoenix Arena',
    category: 'concert',
    dateTime: '2027-05-15T19:00:00.000Z',
    ticketPrice: 75.5,
    seatsAvailable: 120,
  };

  describe('POST /api/events', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).post('/api/events').send(validEventPayload);
      expect(res.status).toBe(401);
    });

    it('rejects non-admin users with 403', async () => {
      const { token } = await createTestUser({ role: 'USER' });
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload);

      expect(res.status).toBe(403);
    });

    it('creates an event when requested by ADMIN', async () => {
      const { token } = await createTestUser({ role: 'ADMIN' });
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'ROCK-2027',
        name: 'Indie Rock Night',
        venue: 'Phoenix Arena',
        category: 'concert',
        ticketPrice: 75.5,
        seatsAvailable: 120,
      });
      expect(res.body.event.id).toBeDefined();
    });

    it('rejects duplicate eventCode (case-insensitive) with 409', async () => {
      const { token } = await createTestUser({ role: 'ADMIN' });
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload);

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...validEventPayload, eventCode: 'rock-2027', name: 'Other Event' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error.code).toBe('EVENT_CODE_ALREADY_EXISTS');
    });

    it('rejects creating an event in the past with 400', async () => {
      const { token } = await createTestUser({ role: 'ADMIN' });
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...validEventPayload, dateTime: '2026-12-01T10:00:00.000Z' });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('requires authentication', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('returns only upcoming events ordered chronologically', async () => {
      const { token } = await createTestUser({ role: 'USER' });

      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-1',
            name: 'Past Show',
            venue: 'Old Hall',
            category: 'theatre',
            dateTime: new Date('2026-12-10T10:00:00.000Z'),
            ticketPrice: 25,
            seatsAvailable: 10,
          },
          {
            eventCode: 'FUT-2',
            name: 'Later Show',
            venue: 'Hall B',
            category: 'concert',
            dateTime: new Date('2027-08-01T18:00:00.000Z'),
            ticketPrice: 60,
            seatsAvailable: 50,
          },
          {
            eventCode: 'FUT-1',
            name: 'Sooner Show',
            venue: 'Hall A',
            category: 'sports',
            dateTime: new Date('2027-02-01T18:00:00.000Z'),
            ticketPrice: 40,
            seatsAvailable: 30,
          },
        ],
      });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events[0].eventCode).toBe('FUT-1');
      expect(res.body.events[1].eventCode).toBe('FUT-2');
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates event details for ADMIN and enforces unique eventCode', async () => {
      const { token } = await createTestUser({ role: 'ADMIN' });
      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload);
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...validEventPayload, eventCode: 'OTHER-2027', name: 'Other Event' });

      const id = first.body.event.id;

      const updateSameCode = await request(app)
        .put(`/api/events/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ eventCode: 'ROCK-2027', name: 'Updated Rock Night', ticketPrice: 90 });

      expect(updateSameCode.status).toBe(200);
      expect(updateSameCode.body.event.name).toBe('Updated Rock Night');
      expect(updateSameCode.body.event.ticketPrice).toBe(90);

      const collideRes = await request(app)
        .put(`/api/events/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ eventCode: 'OTHER-2027' });

      expect(collideRes.status).toBe(409);
    });

    it('returns 404 when updating non-existent event', async () => {
      const { token } = await createTestUser({ role: 'ADMIN' });
      const res = await request(app)
        .put('/api/events/non-existent-id')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Ghost' });

      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes an event without bookings for ADMIN', async () => {
      const { token } = await createTestUser({ role: 'ADMIN' });
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(validEventPayload);

      const id = created.body.event.id;
      const delRes = await request(app)
        .delete(`/api/events/${id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(delRes.status).toBe(200);
      const found = await prisma.event.findUnique({ where: { id } });
      expect(found).toBeNull();
    });

    it('rejects non-admin delete with 403', async () => {
      const admin = await createTestUser({ role: 'ADMIN' });
      const user = await createTestUser({ role: 'USER' });

      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send(validEventPayload);

      const delRes = await request(app)
        .delete(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${user.token}`);

      expect(delRes.status).toBe(403);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('adds seats atomically for ADMIN and rejects non-admin or invalid seat counts', async () => {
      const admin = await createTestUser({ role: 'ADMIN' });
      const user = await createTestUser({ role: 'USER' });

      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${admin.token}`)
        .send(validEventPayload);
      const id = created.body.event.id;

      const userAttempt = await request(app)
        .post(`/api/events/${id}/add-seats`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ seats: 25 });
      expect(userAttempt.status).toBe(403);

      const invalidAttempt = await request(app)
        .post(`/api/events/${id}/add-seats`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ seats: 0 });
      expect(invalidAttempt.status).toBe(400);

      const addRes = await request(app)
        .post(`/api/events/${id}/add-seats`)
        .set('Authorization', `Bearer ${admin.token}`)
        .send({ seats: 50 });

      expect(addRes.status).toBe(200);
      expect(addRes.body.event.seatsAvailable).toBe(170);
    });
  });
});

