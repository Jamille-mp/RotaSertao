import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma.js';
import { audit, requireState, transaction } from '../../lib/operations.js';
import { terminalDate } from '../../domain/terminal-date.js';

const fiscalView = { id: true, name: true, email: true, registration: true, driverId: true };

export async function updateAdminProfile(actorId, { currentPassword, ...identity }, sessionId) {
  const account = await prisma.user.findUniqueOrThrow({ where: { id: actorId } });
  requireState(
    await bcrypt.compare(currentPassword, account.passwordHash),
    'Senha atual incorreta.',
  );
  return transaction(async (db) => {
    const changed = await db.user.updateMany({
      where: { id: actorId, role: 'ADMIN', status: 'ACTIVE', updatedAt: account.updatedAt },
      data: identity,
    });
    requireState(changed.count === 1, 'O perfil mudou. Recarregue a página.');
    if (identity.email !== undefined && identity.email !== account.email) {
      await db.passwordResetToken.deleteMany({ where: { userId: actorId } });
      await db.authSession.deleteMany({ where: { userId: actorId, id: { not: sessionId } } });
    }
    await audit(db, actorId, 'ADMIN_PROFILE_UPDATED', 'User', actorId);
    return { id: actorId };
  });
}

export async function listTeam() {
  const drivers = await prisma.driver.findMany({
    where: { status: 'ACTIVE', route: { status: 'ACTIVE' } },
    select: {
      id: true,
      name: true,
      routeId: true,
      dutyWeekday: true,
      route: { select: { destination: true } },
      fiscal: { select: { ...fiscalView, status: true } },
    },
    orderBy: [{ route: { destination: 'asc' } }, { name: 'asc' }],
  });
  return { weekday: terminalDate().getUTCDay(), drivers };
}

export async function saveFiscal(
  actorId,
  fiscalId,
  { password, dutyWeekday, swapDuty, driverId, ...data },
) {
  const passwordHash = password ? await bcrypt.hash(password, 12) : undefined;
  return transaction(async (db) => {
    const current = fiscalId
      ? await db.user.findFirst({ where: { id: fiscalId, role: 'FISCAL', status: 'ACTIVE' } })
      : null;
    if (fiscalId) requireState(current?.driverId, 'Conta vinculada de fiscal não encontrada.');
    const driver = await db.driver.findFirst({
      where: { id: current?.driverId ?? driverId, status: 'ACTIVE', route: { status: 'ACTIVE' } },
      select: { id: true, routeId: true, dutyWeekday: true },
    });
    requireState(driver, 'Selecione um motorista de uma rota ativa.');
    let swappedDriverId;
    if (dutyWeekday != null && dutyWeekday !== driver.dutyWeekday) {
      const taken = await db.driver.findFirst({
        where: { routeId: driver.routeId, dutyWeekday, id: { not: driver.id } },
        select: { id: true },
      });
      requireState(
        !taken || (current && swapDuty),
        'Este dia já tem um fiscal nesta rota. Marque a opção de trocar os dias.',
        'DUTY_DAY_TAKEN',
      );
      if (taken) {
        await db.driver.update({ where: { id: driver.id }, data: { dutyWeekday: null } });
        await db.driver.update({
          where: { id: taken.id },
          data: { dutyWeekday: driver.dutyWeekday },
        });
        swappedDriverId = taken.id;
      }
    }
    const fiscal = current
      ? await db.user.update({ where: { id: current.id }, data, select: fiscalView })
      : await db.user.create({
          data: { ...data, role: 'FISCAL', driverId: driver.id, passwordHash },
          select: fiscalView,
        });
    await db.driver.update({ where: { id: driver.id }, data: { dutyWeekday } });
    if (current && current.email !== data.email) {
      await db.authSession.deleteMany({ where: { userId: fiscal.id } });
      await db.passwordResetToken.deleteMany({ where: { userId: fiscal.id } });
    }
    await audit(db, actorId, current ? 'FISCAL_UPDATED' : 'FISCAL_CREATED', 'User', fiscal.id, {
      dutyWeekday,
      ...(swappedDriverId && { swappedDriverId }),
    });
    return fiscal;
  });
}

export async function changePassword(actorId, { currentPassword, password }) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: actorId } });
  requireState(await bcrypt.compare(currentPassword, user.passwordHash), 'Senha atual incorreta.');
  const passwordHash = await bcrypt.hash(password, 12);
  return transaction(async (db) => {
    const result = await db.user.updateMany({
      where: { id: user.id, passwordHash: user.passwordHash, status: 'ACTIVE' },
      data: { passwordHash },
    });
    requireState(result.count === 1, 'A conta mudou. Entre novamente.');
    await db.authSession.deleteMany({ where: { userId: user.id } });
    await db.passwordResetToken.deleteMany({ where: { userId: user.id } });
    await audit(db, actorId, 'PASSWORD_CHANGED', 'User', user.id);
    return { id: user.id };
  });
}
