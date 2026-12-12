import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@eventbook.local').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'Admin@12345';
  const adminName = process.env.ADMIN_NAME ?? 'System Admin';

  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { name: adminName, role: 'ADMIN' },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  const demoUserPasswordHash = await bcrypt.hash('User@12345', 10);
  await prisma.user.upsert({
    where: { email: 'user@eventbook.local' },
    update: {},
    create: {
      name: 'Demo Attendee',
      email: 'user@eventbook.local',
      passwordHash: demoUserPasswordHash,
      role: 'USER',
    },
  });

  const now = Date.now();
  const daysFromNow = (days: number) => new Date(now + days * 24 * 60 * 60 * 1000);

  const sampleEvents = [
    {
      eventCode: 'CONF-2027-01',
      name: 'Craftsmanship & XP Summit',
      venue: 'Incubyte Convention Center, Pune',
      category: 'conference',
      dateTime: daysFromNow(14),
      ticketPrice: 129.0,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CONC-2027-02',
      name: 'Indie Horizon Live',
      venue: 'Phoenix Amphitheatre, Bengaluru',
      category: 'concert',
      dateTime: daysFromNow(21),
      ticketPrice: 65.5,
      seatsAvailable: 85,
    },
    {
      eventCode: 'SPRT-2027-03',
      name: 'Premier City Derby Final',
      venue: 'National Sports Arena, Ahmedabad',
      category: 'sports',
      dateTime: daysFromNow(30),
      ticketPrice: 95.0,
      seatsAvailable: 250,
    },
    {
      eventCode: 'THTR-2027-04',
      name: 'The Midnight Playwright',
      venue: 'Prithvi Cultural Hall, Mumbai',
      category: 'theatre',
      dateTime: daysFromNow(40),
      ticketPrice: 45.0,
      seatsAvailable: 0,
    },
    {
      eventCode: 'CONF-2027-05',
      name: 'Cloud & TypeScript Architecture Forum',
      venue: 'Tech Park Auditorium, Hyderabad',
      category: 'conference',
      dateTime: daysFromNow(55),
      ticketPrice: 149.99,
      seatsAvailable: 60,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log('Seed completed: Admin, Demo User, and sample upcoming events ensured.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

