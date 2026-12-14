import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();
async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@clinicabornello.local').toLowerCase().trim();
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'change-this-password';
  if (password === 'change-this-password')
    console.warn('Defina SEED_ADMIN_PASSWORD para uma senha local própria.');
  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: process.env.SEED_ADMIN_NAME ?? 'Administradora',
      email,
      passwordHash: await hash(password, 12),
    },
  });
  await prisma.installation.upsert({
    where: { id: 'primary' },
    update: {},
    create: { id: 'primary', ownerId: user.id },
  });
  console.log(`Conta inicial disponível: ${email}`);
}
main().finally(() => prisma.$disconnect());
