import bcrypt from 'bcryptjs';
import { PrismaClient, UserRole } from '@prisma/client';
import { addDemoRoutes } from './demo-routes.js';
import { terminalDate } from '../src/domain/terminal-date.js';

const database = new URL(process.env.DATABASE_URL ?? 'postgresql://invalid/');
if (
  process.env.NODE_ENV === 'production' ||
  !['localhost', '127.0.0.1', '[::1]'].includes(database.hostname) ||
  database.pathname !== '/rotasertao'
) {
  throw new Error('O seed de demonstração só pode ser usado no banco local rotasertao.');
}

const demoPassword = process.env.DEMO_ACCOUNT_PASSWORD;
if (!demoPassword || demoPassword.length < 12) {
  throw new Error('Defina DEMO_ACCOUNT_PASSWORD com pelo menos 12 caracteres para o seed local.');
}
const prisma = new PrismaClient();

async function main() {
  const demoHash = await bcrypt.hash(demoPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@rotasertao.local' },
    update: {},
    create: {
      name: 'Administrador',
      email: 'admin@rotasertao.local',
      registration: 'ADM-001',
      passwordHash: demoHash,
      role: UserRole.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: 'fiscal@rotasertao.local' },
    update: {},
    create: {
      name: 'João Silva',
      email: 'fiscal@rotasertao.local',
      registration: 'FIS-001',
      passwordHash: demoHash,
      role: UserRole.FISCAL,
      activeBooth: 'Guichê 01',
    },
  });

  await prisma.user.upsert({
    where: { email: 'fiscal2@rotasertao.local' },
    update: {},
    create: {
      name: 'Marina Santos',
      email: 'fiscal2@rotasertao.local',
      registration: 'FIS-002',
      passwordHash: demoHash,
      role: UserRole.FISCAL,
    },
  });

  const routes = await addDemoRoutes(prisma);

  const drivers = [
    ['José Carlos', 'ABC-1234', 'Sprinter', 'Buíque', 1],
    ['Ana Paula Santos', 'PKL-2098', 'Ducato', 'Buíque', 2],
    ['Antônio Oliveira', 'KLM-6879', 'Master', 'Tupanatinga', 1],
    ['Maria do Carmo', 'PCD-3032', 'Sprinter', 'Tupanatinga', 2],
    ['Francisco Lima', 'PTH-8520', 'Ducato', 'Sertânia', 1],
    ['Cláudia Ribeiro', 'RST2A06', 'Master', 'Buíque', 3],
    ['Rafael Gomes', 'RST2A07', 'Sprinter', 'Buíque', 4],
    ['Lúcia Andrade', 'RST2A08', 'Ducato', 'Buíque', 5],
    ['Marcelo Torres', 'RST2A09', 'Master', 'Tupanatinga', 3],
    ['Beatriz Melo', 'RST2A10', 'Sprinter', 'Tupanatinga', 4],
    ['Edson Rocha', 'RST2A11', 'Ducato', 'Tupanatinga', 5],
    ['Helena Costa', 'RST2A12', 'Master', 'Sertânia', 2],
    ['Roberto Alves', 'RST2A13', 'Sprinter', 'Sertânia', 3],
    ['Silvana Pereira', 'RST2A14', 'Ducato', 'Sertânia', 4],
    ['Daniel Nunes', 'RST2A15', 'Master', 'Sertânia', 5],
    ['Paulo Ferreira', 'RST2A16', 'Master', 'Buíque', 6],
    ['Renata Lima', 'RST2A17', 'Sprinter', 'Tupanatinga', 6],
    ['Marcos Santana', 'RST2A18', 'Ducato', 'Sertânia', 6],
  ];
  for (const [index, [name, plate, model, destination, dutyWeekday]] of drivers.entries()) {
    const number = String(index + 1).padStart(3, '0');
    const cpf = String(101 + index).padStart(11, '0');
    const cnh = '80000000' + number;
    const legacyCnh = 'CNH-' + (1001 + index);
    const routeId = routes.find((route) => route.destination === destination).id;
    const driver = await prisma.driver.upsert({
      where: { cpf },
      update: {},
      create: {
        name,
        cpf,
        cnh,
        routeId,
        dutyWeekday,
        cnhExpiresAt: new Date('2028-12-31'),
        vehicles: {
          create: { plate, model, inspectionExpiresAt: new Date('2028-12-31') },
        },
      },
    });
    if (![legacyCnh, cnh].includes(driver.cnh) || driver.status !== 'ACTIVE') continue;
    await prisma.driver.updateMany({ where: { id: driver.id, cnh: legacyCnh }, data: { cnh } });
    await prisma.driver.updateMany({ where: { id: driver.id, routeId: null }, data: { routeId } });
    if (
      !driver.dutyWeekday &&
      (!driver.routeId || driver.routeId === routeId) &&
      !(await prisma.driver.findFirst({ where: { routeId, dutyWeekday }, select: { id: true } }))
    ) {
      await prisma.driver.update({ where: { id: driver.id }, data: { dutyWeekday } });
    }
    const legacyAccount =
      index === 0
        ? ['fiscal@rotasertao.local', 'FIS-001']
        : index === 2
          ? ['fiscal2@rotasertao.local', 'FIS-002']
          : null;
    if (legacyAccount) {
      await prisma.user.updateMany({
        where: {
          email: legacyAccount[0],
          registration: legacyAccount[1],
          role: UserRole.FISCAL,
          driverId: null,
        },
        data: { name, driverId: driver.id, activeBooth: null },
      });
    }
    if (!(await prisma.user.findUnique({ where: { driverId: driver.id }, select: { id: true } }))) {
      await prisma.user.upsert({
        where: { email: `fiscal-rota-${number}@rotasertao.local` },
        update: {},
        create: {
          name,
          email: `fiscal-rota-${number}@rotasertao.local`,
          registration: `FIS-ROTA-${number}`,
          passwordHash: demoHash,
          role: UserRole.FISCAL,
          driverId: driver.id,
        },
      });
    }
  }

  await prisma.associationPolicy.upsert({
    where: { id: 'association' },
    update: {},
    create: { id: 'association', startMonth: terminalDate().toISOString().slice(0, 7) },
  });

  console.info(`Seed concluído para ${admin.email} e ${routes.length} rotas de demonstração.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
