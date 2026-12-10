import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const input = z
  .object({
    ACCOUNT_NAME: z.string().trim().min(2).max(100),
    ACCOUNT_EMAIL: z.email().transform((value) => value.toLowerCase()),
    ACCOUNT_REGISTRATION: z.string().trim().min(1).max(50),
    ACCOUNT_PASSWORD: z
      .string()
      .min(12)
      .refine((value) => Buffer.byteLength(value) <= 72),
    ACCOUNT_ROLE: z.literal('ADMIN'),
  })
  .safeParse(process.env);

if (!input.success) {
  console.error(
    'Variáveis de conta inválidas: ' + input.error.issues.map(({ path }) => path[0]).join(', '),
  );
  process.exitCode = 1;
} else {
  const account = input.data;
  const prisma = new PrismaClient();
  try {
    await prisma.user.create({
      data: {
        name: account.ACCOUNT_NAME,
        email: account.ACCOUNT_EMAIL,
        registration: account.ACCOUNT_REGISTRATION,
        role: account.ACCOUNT_ROLE,
        passwordHash: await bcrypt.hash(account.ACCOUNT_PASSWORD, 12),
      },
    });
    console.info('Conta criada com sucesso. Remova as variáveis ACCOUNT_*.');
  } catch (error) {
    console.error(
      error.code === 'P2002'
        ? 'E-mail ou matrícula já existe; nenhuma conta foi alterada.'
        : 'Não foi possível criar a conta. Confira a conexão e as migrações.',
    );
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
