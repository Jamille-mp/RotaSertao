import { terminalDate } from '../../domain/terminal-date.js';
import { audit, requireState, transaction } from '../../lib/operations.js';
import { prisma } from '../../lib/prisma.js';

const policyId = 'association';
const contribution = 5000;
const dueDay = 10;
const monthOf = (date) => date.toISOString().slice(0, 7);
const indexOfMonth = (month) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
const monthFromIndex = (value) =>
  `${Math.floor(value / 12)}-${String((value % 12) + 1).padStart(2, '0')}`;

// A competence expires after the end of day 10 in the terminal's local calendar.
export async function findOverdueDrivers(db, drivers, date = terminalDate()) {
  const ids = new Set();
  if (!drivers.length) return ids;
  const policy = await db.associationPolicy.findUnique({ where: { id: policyId } });
  if (!policy) return ids;
  const available = indexOfMonth(monthOf(date)) - (date.getUTCDate() <= dueDay ? 1 : 0);
  const policyStart = indexOfMonth(policy.startMonth);
  if (available < policyStart) return ids;
  const payments = await db.associationContribution.findMany({
    where: {
      driverId: { in: [...new Set(drivers.map(({ id }) => id))] },
      month: { gte: policy.startMonth, lte: monthFromIndex(available) },
    },
    select: { driverId: true, month: true },
  });
  const byDriver = new Map();
  for (const payment of payments) {
    const months = byDriver.get(payment.driverId) ?? [];
    months.push(indexOfMonth(payment.month));
    byDriver.set(payment.driverId, months);
  }
  for (const driver of drivers) {
    const start = Math.max(policyStart, indexOfMonth(monthOf(terminalDate(driver.createdAt))));
    if (
      start <= available &&
      (byDriver.get(driver.id) ?? []).filter((month) => month >= start).length <
        available - start + 1
    )
      ids.add(driver.id);
  }
  return ids;
}

export async function listAssociation(month = monthOf(terminalDate())) {
  const [policy, drivers, expenses] = await Promise.all([
    prisma.associationPolicy.findUnique({ where: { id: policyId } }),
    prisma.driver.findMany({
      where: {
        OR: [
          { status: 'ACTIVE', route: { status: 'ACTIVE' } },
          { contributions: { some: { month } } },
        ],
      },
      select: {
        id: true,
        name: true,
        status: true,
        createdAt: true,
        route: { select: { destination: true, status: true } },
        contributions: {
          where: { month },
          select: { id: true, receivedAt: true, amountCents: true },
        },
      },
      orderBy: [{ route: { destination: 'asc' } }, { name: 'asc' }],
    }),
    prisma.associationExpense.findMany({ where: { month }, orderBy: { recordedAt: 'desc' } }),
  ]);
  const currentMonth = monthOf(terminalDate());
  return {
    month,
    currentMonth,
    contribution,
    dueDay,
    startMonth: policy?.startMonth ?? null,
    expenses,
    drivers: drivers.map(({ contributions: payments, ...driver }) => ({
      id: driver.id,
      name: driver.name,
      route: driver.route?.destination,
      payment: payments[0] ?? null,
      expected: Boolean(
        policy &&
        driver.status === 'ACTIVE' &&
        driver.route?.status === 'ACTIVE' &&
        month >= policy.startMonth &&
        month >= monthOf(terminalDate(driver.createdAt)) &&
        month <= currentMonth,
      ),
    })),
  };
}

export function configureAssociation(actorId, month) {
  return transaction(async (db) => {
    requireState(month >= monthOf(terminalDate()), 'Escolha a competência atual ou uma futura.');
    requireState(
      !(await db.associationPolicy.findUnique({ where: { id: policyId } })),
      'A contribuição já está configurada.',
    );
    await db.associationPolicy.create({ data: { id: policyId, startMonth: month } });
    await audit(db, actorId, 'ASSOCIATION_CONFIGURED', 'AssociationPolicy', policyId, { month });
    return { month };
  });
}

export function receiveContribution(actorId, driverId, month) {
  return transaction(async (db) => {
    const policy = await db.associationPolicy.findUnique({ where: { id: policyId } });
    const driver = await db.driver.findFirst({
      where: { id: driverId, status: 'ACTIVE', route: { status: 'ACTIVE' } },
      select: { createdAt: true },
    });
    requireState(
      policy &&
        driver &&
        month >= policy.startMonth &&
        month <= monthOf(terminalDate()) &&
        month >= monthOf(terminalDate(driver.createdAt)),
      'Não há contribuição prevista para este motorista e mês.',
    );
    const where = { driverId_month: { driverId, month } };
    requireState(
      !(await db.associationContribution.findUnique({ where })),
      'Esta contribuição já foi registrada.',
      'CONTRIBUTION_EXISTS',
    );
    const receipt = await db.associationContribution.create({
      data: { driverId, month, amountCents: contribution },
    });
    await audit(
      db,
      actorId,
      'ASSOCIATION_CONTRIBUTION_RECEIVED',
      'AssociationContribution',
      receipt.id,
      { driverId, month, amountCents: contribution },
    );
    return receipt;
  });
}

export function recordAssociationExpense(actorId, data) {
  return transaction(async (db) => {
    const policy = await db.associationPolicy.findUnique({ where: { id: policyId } });
    requireState(
      policy && data.month >= policy.startMonth && data.month <= monthOf(terminalDate()),
      'Escolha uma competência ativa.',
    );
    const expense = await db.associationExpense.create({ data });
    await audit(db, actorId, 'ASSOCIATION_EXPENSE_RECORDED', 'AssociationExpense', expense.id, {
      month: data.month,
      amountCents: data.amountCents,
    });
    return expense;
  });
}
