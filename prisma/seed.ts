// Database Seeding Script
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('demo1234', 12);

  await prisma.user.upsert({
    where: { email: 'demo@meridian.app' },
    update: {},
    create: {
      email: 'demo@meridian.app',
      name: 'Demo User',
      password: hashedPassword,
    },
  });

  console.log('Database seeded successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
