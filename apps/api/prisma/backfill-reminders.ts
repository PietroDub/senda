import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const existingSessions = await prisma.session.findMany({
    select: { id: true, scheduledAt: true, reminderAt: true },
  });
  for (const session of existingSessions) {
    if (session.reminderAt) continue;
    await prisma.session.update({
      where: { id: session.id },
      data: { reminderAt: new Date(session.scheduledAt.getTime() - 24 * 60 * 60 * 1000) },
    });
  }
}

main().finally(() => prisma.$disconnect());
