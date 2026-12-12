import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { createTestUser } from '../helpers/testAuth';

describe('GET /api/events/search (Integration)', () => {
  const fixedNow = new Date('2027-01-01T10:00:00.000Z');
  const app = createApp({ clock: { now: () => fixedNow } });

  beforeEach(async () => {
    await prisma.event.createMany({
      data: [
        {
          eventCode: 'JAZZ-01',
          name: 'Midnight Jazz Gala',
          venue: 'Blue Note Pune',
          category: 'concert',
          dateTime: new Date('2027-03-10T20:00:00.000Z'),
          ticketPrice: 45,
          seatsAvailable: 80,
        },
        {
          eventCode: 'DEV-01',
          name: 'TypeScript Summit',
          venue: 'Grand Tech Center',
          category: 'conference',
          dateTime: new Date('2027-04-20T09:00:00.000Z'),
          ticketPrice: 150,
          seatsAvailable: 200,
        },
        {
          eventCode: 'CRICKET-01',
          name: 'City Premier Cup',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: new Date('2027-06-05T16:00:00.000Z'),
          ticketPrice: 90,
          seatsAvailable: 500,
        },
        {
          eventCode: 'PAST-JAZZ',
          name: 'Past Jazz Night',
          venue: 'Blue Note Pune',
          category: 'concert',
          dateTime: new Date('2026-12-01T20:00:00.000Z'),
          ticketPrice: 40,
          seatsAvailable: 10,
        },
      ],
    });
  });

  it('filters by name and venue case-insensitively and excludes past events', async () => {
    const { token } = await createTestUser();

    const byName = await request(app)
      .get('/api/events/search?name=jazz')
      .set('Authorization', `Bearer ${token}`);
    expect(byName.status).toBe(200);
    expect(byName.body.events).toHaveLength(1);
    expect(byName.body.events[0].eventCode).toBe('JAZZ-01');

    const byVenue = await request(app)
      .get('/api/events/search?venue=stadium')
      .set('Authorization', `Bearer ${token}`);
    expect(byVenue.status).toBe(200);
    expect(byVenue.body.events).toHaveLength(1);
    expect(byVenue.body.events[0].eventCode).toBe('CRICKET-01');
  });

  it('filters by category, date range, and price range', async () => {
    const { token } = await createTestUser();

    const byCategory = await request(app)
      .get('/api/events/search?category=CONFERENCE')
      .set('Authorization', `Bearer ${token}`);
    expect(byCategory.status).toBe(200);
    expect(byCategory.body.events).toHaveLength(1);
    expect(byCategory.body.events[0].eventCode).toBe('DEV-01');

    const byPriceRange = await request(app)
      .get('/api/events/search?minPrice=40&maxPrice=100')
      .set('Authorization', `Bearer ${token}`);
    expect(byPriceRange.status).toBe(200);
    expect(byPriceRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'JAZZ-01',
      'CRICKET-01',
    ]);

    const byDateRange = await request(app)
      .get(
        '/api/events/search?startDate=2027-04-01T00:00:00.000Z&endDate=2027-05-01T00:00:00.000Z',
      )
      .set('Authorization', `Bearer ${token}`);
    expect(byDateRange.status).toBe(200);
    expect(byDateRange.body.events).toHaveLength(1);
    expect(byDateRange.body.events[0].eventCode).toBe('DEV-01');
  });

  it('rejects invalid price or date ranges with 400', async () => {
    const { token } = await createTestUser();

    const badPrice = await request(app)
      .get('/api/events/search?minPrice=200&maxPrice=50')
      .set('Authorization', `Bearer ${token}`);
    expect(badPrice.status).toBe(400);

    const badDate = await request(app)
      .get(
        '/api/events/search?startDate=2027-08-01T00:00:00.000Z&endDate=2027-02-01T00:00:00.000Z',
      )
      .set('Authorization', `Bearer ${token}`);
    expect(badDate.status).toBe(400);
  });
});

