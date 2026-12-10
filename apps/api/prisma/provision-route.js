import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const routeName = z.string().trim().min(2).max(100);
const input = z
  .object({ ROUTE_ORIGIN: routeName, ROUTE_DESTINATION: routeName, ROUTE_FEE: z.undefined() })
  .safeParse(process.env);
if (!input.success || input.data.ROUTE_ORIGIN === input.data.ROUTE_DESTINATION) {
  console.error('Confira origem e destino. Remova ROUTE_FEE: o sistema não cobra por saída.');
  process.exitCode = 1;
} else {
  const prisma = new PrismaClient();
  try {
    await prisma.route.create({
      data: {
        origin: input.data.ROUTE_ORIGIN,
        destination: input.data.ROUTE_DESTINATION,
        feeAmount: 0,
        departureFeeEnabled: false,
      },
    });
    console.info('Rota criada com sucesso.');
  } catch (error) {
    console.error(error.code === 'P2002' ? 'A rota já existe.' : 'Não foi possível criar a rota.');
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
