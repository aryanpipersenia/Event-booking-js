import { describe, it, expect, vi } from 'vitest';
import { EventService } from '../../src/modules/events/event.service';
import { ConflictError, ValidationError } from '../../src/errors/AppError';

const FIXED_NOW = new Date('2027-01-01T10:00:00.000Z');
const fixedClock = { now: () => FIXED_NOW };

function createMockEventRepo() {
  return {
    findById: vi.fn(),
    findByEventCode: vi.fn(),
    findUpcoming: vi.fn(),
    searchUpcoming: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    addSeats: vi.fn(),
    hasBookings: vi.fn(),
  };
}

describe('EventService (Unit)', () => {
  it('rejects creating an event in the past with ValidationError', async () => {
    const repo = createMockEventRepo();
    const service = new EventService(repo, fixedClock);

    await expect(
      service.createEvent({
        eventCode: 'PAST-01',
        name: 'Old Concert',
        venue: 'Arena',
        category: 'concert',
        dateTime: new Date('2026-12-31T23:59:59.000Z'),
        ticketPrice: 50,
        seatsAvailable: 100,
      }),
    ).rejects.toThrow(ValidationError);

    expect(repo.create).not.toHaveBeenCalled();
  });

  it('rejects creating an event with duplicate eventCode', async () => {
    const repo = createMockEventRepo();
    repo.findByEventCode.mockResolvedValue({ id: 'existing-id', eventCode: 'CONF-2027' });
    const service = new EventService(repo, fixedClock);

    await expect(
      service.createEvent({
        eventCode: 'CONF-2027',
        name: 'Tech Conf',
        venue: 'Hall A',
        category: 'conference',
        dateTime: new Date('2027-06-01T10:00:00.000Z'),
        ticketPrice: 120,
        seatsAvailable: 200,
      }),
    ).rejects.toThrow(ConflictError);
  });

  it('allows updating an event while keeping its own eventCode', async () => {
    const repo = createMockEventRepo();
    const existing = {
      id: 'evt-1',
      eventCode: 'CONF-2027',
      name: 'Old Name',
      venue: 'Hall A',
      category: 'conference',
      dateTime: new Date('2027-06-01T10:00:00.000Z'),
      ticketPrice: 100,
      seatsAvailable: 50,
      createdAt: FIXED_NOW,
      updatedAt: FIXED_NOW,
    };
    repo.findById.mockResolvedValue(existing);
    repo.findByEventCode.mockResolvedValue(existing);
    repo.update.mockResolvedValue({ ...existing, name: 'New Name' });

    const service = new EventService(repo, fixedClock);
    const updated = await service.updateEvent('evt-1', {
      eventCode: 'CONF-2027',
      name: 'New Name',
    });

    expect(updated.name).toBe('New Name');
    expect(repo.update).toHaveBeenCalledTimes(1);
  });

  it('rejects deleting an event that already has bookings', async () => {
    const repo = createMockEventRepo();
    repo.findById.mockResolvedValue({ id: 'evt-1' });
    repo.hasBookings.mockResolvedValue(true);

    const service = new EventService(repo, fixedClock);

    await expect(service.deleteEvent('evt-1')).rejects.toThrow(ConflictError);
    expect(repo.delete).not.toHaveBeenCalled();
  });
});

