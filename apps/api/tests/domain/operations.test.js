import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import express from 'express';
import request from 'supertest';

const url = process.env.ROTASERTAO_TEST_DATABASE_URL;
describe.runIf(Boolean(url))('Operação com PostgreSQL', () => {
  let app, db, admin, fiscal, backup, otherFiscal, route, other, vehicle, second, expired, scale;
  const day = new Date('2026-12-09T15:00:00Z');
  const password = 'test-password-only';
  const tokens = new Map();
  const key = String(Date.now());
  const auth = (req, user = admin) => req.set('Authorization', 'Bearer ' + tokens.get(user.id));
  const login = (user, secret = password) =>
    request(app).post('/api/auth/login').send({ identifier: user.email, password: secret });
  const accept = async (user) => {
    const { data } = (await auth(request(app).get('/api/me'), user).expect(200)).body;
    await auth(request(app).post('/api/me/terms'), user)
      .send({ version: data.privacy.version, accepted: true })
      .expect(200);
  };

  beforeAll(async () => {
    if (
      !/^rotasertao_integration(?:_[a-z0-9]+)*$/.test(new URL(url).searchParams.get('schema') ?? '')
    )
      throw new Error('Use um schema isolado.');
    process.env.DATABASE_URL = url;
    process.env.JWT_SECRET = 'integration-test-secret-with-more-than-32-bytes';
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(day);
    ({ prisma: db } = await import('../../src/lib/prisma.js'));
    ({ app } = await import('../../src/app.js'));
    const hash = await bcrypt.hash(password, 4);
    const account = (suffix, role, driverId) =>
      db.user.create({
        data: {
          name: suffix,
          registration: key + suffix,
          email: key + suffix.toLowerCase() + '@test.local',
          role,
          driverId,
          passwordHash: hash,
        },
      });
    const createVehicle = async (suffix, routeId, dutyWeekday, expiry = '2099-01-01') => {
      const driver = await db.driver.create({
        data: {
          name: suffix,
          cpf: key + suffix,
          cnh: key + suffix,
          routeId,
          dutyWeekday,
          createdAt: day,
          cnhExpiresAt: new Date(expiry),
        },
      });
      return db.vehicle.create({
        data: {
          plate: key + suffix,
          model: 'Van',
          driverId: driver.id,
          inspectionExpiresAt: new Date('2099-01-01'),
        },
      });
    };
    route = await db.route.create({
      data: {
        origin: 'Arcoverde',
        destination: key + 'A',
        feeAmount: 0,
        departureFeeEnabled: true,
      },
    });
    other = await db.route.create({
      data: { origin: 'Arcoverde', destination: key + 'B', feeAmount: 0 },
    });
    vehicle = await createVehicle('DriverA', route.id, 3);
    second = await createVehicle('DriverB', route.id, 6);
    const carC = await createVehicle('DriverC', other.id, 3);
    expired = await createVehicle('Expired', route.id, null, '2000-01-01');
    admin = await account('Admin', 'ADMIN');
    fiscal = await account('FiscalA', 'FISCAL', vehicle.driverId);
    backup = await account('FiscalB', 'FISCAL', second.driverId);
    otherFiscal = await account('FiscalC', 'FISCAL', carC.driverId);
    await db.authThrottle.deleteMany();
    for (const user of [admin, fiscal, backup, otherFiscal]) {
      const logged = await login(user).expect(200);
      tokens.set(user.id, logged.body.data.token);
    }
  }, 90000);
  afterAll(async () => {
    vi.useRealTimers();
    await db?.$disconnect();
  });

  it('exige ciência da versão atual e registra um aceite por conta', async () => {
    const policy = (await request(app).get('/api/privacy').expect(200)).body.data;
    const refused = await auth(request(app).get('/api/dashboard')).expect(403);
    expect(refused.body.error.code).toBe('TERMS_REQUIRED');
    const details = await auth(request(app).get('/api/me')).expect(200);
    expect(details.headers['cache-control']).toBe('no-store');
    expect(details.body.data.privacy.accepted).toBe(false);
    await auth(request(app).post('/api/me/terms'))
      .send({ version: 'older', accepted: true })
      .expect(409);
    for (const user of [admin, fiscal, backup, otherFiscal]) await accept(user);
    await accept(admin);
    expect(
      await db.termsAcknowledgement.count({ where: { userId: admin.id, version: policy.version } }),
    ).toBe(1);
  }, 45000);

  it('permite ao fiscal do dia preparar e publicar a escala da própria rota', async () => {
    const prepare = (vehicleIds, selectedRoute = route.id) =>
      auth(request(app).post('/api/scales/queue')).send({ routeId: selectedRoute, vehicleIds });
    await auth(request(app).get('/api/scales'), backup).expect(403);
    const own = (await auth(request(app).get('/api/scales'), fiscal).expect(200)).body.data;
    expect(own.routes.map(({ id }) => id)).toEqual([route.id]);
    expect(own.drivers.map(({ id }) => id)).toContain(vehicle.driverId);
    const adminView = (await auth(request(app).get('/api/scales')).expect(200)).body.data;
    expect(adminView.routes.map(({ id }) => id)).toEqual(
      expect.arrayContaining([route.id, other.id]),
    );
    const refused = await auth(request(app).post('/api/scales/queue'), fiscal)
      .send({ routeId: other.id, vehicleIds: [second.id] })
      .expect(403);
    expect(refused.body.error.code).toBe('ROUTE_OUT_OF_SCOPE');
    await prepare([expired.id]).expect(422);
    const mismatch = await prepare([second.id], other.id).expect(409);
    expect(mismatch.body.error.code).toBe('DRIVER_ROUTE_MISMATCH');
    scale = (
      await auth(request(app).post('/api/scales/queue'), fiscal)
        .send({ routeId: route.id, vehicleIds: [second.id] })
        .expect(201)
    ).body.data;
    await auth(request(app).post('/api/scales/' + scale.id + '/publish'), otherFiscal).expect(409);
    await auth(request(app).post('/api/scales/' + scale.id + '/publish'), fiscal).expect(200);
    expect((await db.dailyScale.findUniqueOrThrow({ where: { id: scale.id } })).dutyFiscalId).toBe(
      fiscal.id,
    );
    await auth(request(app).get('/api/patio')).expect(403);
    await auth(request(app).get('/api/patio'), backup).expect(403);
    const backupProfile = (await auth(request(app).get('/api/me'), backup).expect(200)).body.data;
    expect(backupProfile.duty).toMatchObject({
      route: { destination: route.destination },
      weekday: 6,
      onDuty: false,
    });
    const queues = (await auth(request(app).get('/api/patio'), fiscal).expect(200)).body.data;
    expect(queues.map(({ id }) => id)).toEqual([scale.id]);
    expect(queues[0].entries[0].vehicle.driver).toEqual({ name: 'DriverB' });
  }, 45000);

  it('registra saída sem cobrança, restringe o escopo e transfere retorno no novo dia', async () => {
    const entry = scale.entries[0];
    const advance = (by, status, extra = {}) =>
      auth(request(app).post('/api/patio/' + entry.id + '/advance'), by).send({
        status,
        queuePosition: 1,
        ...extra,
      });
    await advance(otherFiscal, 'BOARDING').expect(409);
    await advance(backup, 'BOARDING').expect(403);
    await advance(fiscal, 'BOARDING').expect(200);
    await advance(fiscal, 'IN_TRANSIT', { cashGiven: 15 }).expect(422);
    const result = await advance(fiscal, 'IN_TRANSIT').expect(200);
    const trip = await db.trip.findUniqueOrThrow({
      where: { id: result.body.data.tripId },
      include: { fee: true },
    });
    expect(trip.feeExpected).toBe(false);
    expect(trip.fee).toBeNull();
    const dashboard = (await auth(request(app).get('/api/dashboard')).expect(200)).body.data;
    expect(dashboard).toMatchObject({ departures: 1, inTransit: 1 });
    expect(dashboard).not.toHaveProperty('receipts');
    vi.setSystemTime(new Date('2026-12-12T15:00:00Z'));
    try {
      for (const user of [fiscal, backup])
        tokens.set(user.id, (await login(user).expect(200)).body.data.token);
      await advance(fiscal, 'COMPLETED').expect(403);
      await advance(backup, 'COMPLETED').expect(200);
    } finally {
      vi.setSystemTime(day);
      for (const user of [fiscal, backup])
        tokens.set(user.id, (await login(user).expect(200)).body.data.token);
    }
  }, 45000);

  it('inclui motoristas aptos no fim de uma fila publicada sem reordenar posições', async () => {
    const original = scale.entries[0];
    await auth(request(app).post('/api/patio/' + original.id + '/requeue'), fiscal)
      .send({ queuePosition: 1 })
      .expect(200);
    const add = (by, ids) =>
      auth(request(app).post('/api/scales/' + scale.id + '/entries'), by).send({ vehicleIds: ids });
    await add(backup, [vehicle.id]).expect(403);
    await add(otherFiscal, [vehicle.id]).expect(409);
    await add(fiscal, [expired.id]).expect(409);
    expect((await add(fiscal, [vehicle.id]).expect(201)).body.data.added).toBe(1);
    const duplicate = await add(admin, [vehicle.id]).expect(409);
    expect(duplicate.body.error.code).toBe('DRIVER_ALREADY_IN_SCALE');
    const entries = await db.scaleEntry.findMany({
      where: { scaleId: scale.id },
      orderBy: { queuePosition: 'asc' },
    });
    expect(
      entries.map(({ vehicleId, position, queuePosition }) => [vehicleId, position, queuePosition]),
    ).toEqual([
      [second.id, 1, 2],
      [vehicle.id, 2, 3],
    ]);
    expect(
      await db.auditLog.count({
        where: { action: 'SCALE_DRIVERS_ADDED', userId: fiscal.id, entityId: scale.id },
      }),
    ).toBe(1);
  }, 45000);

  it('edita o rodízio da conta e mantém a matrícula imutável', async () => {
    const save = (id, body) => auth(request(app).patch('/api/staff/fiscals/' + id)).send(body);
    const details = { name: fiscal.name, email: fiscal.email, dutyWeekday: 6 };
    await save(fiscal.id, details).expect(409);
    await save(fiscal.id, { ...details, registration: 'INVALID', swapDuty: true }).expect(422);
    await save(fiscal.id, { ...details, swapDuty: true }).expect(200);
    await auth(request(app).get('/api/patio'), fiscal).expect(403);
    await auth(request(app).get('/api/patio'), backup).expect(200);
    await save(fiscal.id, { ...details, dutyWeekday: 3, swapDuty: true }).expect(200);
    await auth(request(app).patch('/api/me'))
      .send({ registration: 'INVALID', currentPassword: password })
      .expect(422);
    await auth(request(app).patch('/api/me'))
      .send({ name: 'Admin atualizado', currentPassword: password })
      .expect(200);
    await expect(
      db.user.update({ where: { id: admin.id }, data: { registration: 'another' } }),
    ).rejects.toThrow();
    const me = (await auth(request(app).get('/api/me')).expect(200)).body.data;
    expect(me).toMatchObject({ registration: admin.registration, name: 'Admin atualizado' });
    expect(me).not.toHaveProperty('passwordHash');
  }, 45000);

  it('restringe documentos, lista rota e mantém caixa apenas para a associação', async () => {
    await auth(request(app).get('/api/registry'), fiscal).expect(403);
    await auth(request(app).get('/api/association'), fiscal).expect(403);
    const roster = (await auth(request(app).get('/api/registry')).expect(200)).body.data;
    expect(roster.drivers.find(({ id }) => id === vehicle.driverId).route.destination).toBe(
      route.destination,
    );
    const month = '2026-12';
    await auth(request(app).post('/api/association/policy')).send({ month }).expect(201);
    const pay = () =>
      auth(request(app).post('/api/association/contributions')).send({
        month,
        driverId: vehicle.driverId,
      });
    expect((await pay().expect(201)).body.data.amountCents).toBe(5000);
    await pay().expect(409);
    await auth(request(app).post('/api/association/expenses'))
      .send({ month, description: 'Fardamento', category: 'FARDAMENTO', amountCents: 2000 })
      .expect(201);
    const { findOverdueDrivers } = await import('../../src/modules/association/service.js');
    const drivers = await db.driver.findMany({
      where: { id: { in: [vehicle.driverId, second.driverId] } },
    });
    expect((await findOverdueDrivers(db, drivers, new Date('2026-12-10'))).size).toBe(0);
    expect([...(await findOverdueDrivers(db, drivers, new Date('2026-12-11')))]).toEqual([
      second.driverId,
    ]);
    await auth(request(app).get('/api/shifts'), fiscal).expect(404);
  }, 45000);

  it('revoga sessões e consome o link de recuperação apenas uma vez', async () => {
    const { createAuthRoutes } = await import('../../src/routes/auth-routes.js');
    const { errorHandler } = await import('../../src/middlewares/error-handler.js');
    let receiveMail;
    const email = new Promise((resolve) => {
      receiveMail = resolve;
    });
    const recovery = express();
    recovery.use(express.json(), createAuthRoutes({ sendResetEmail: receiveMail }), errorHandler);
    const first = tokens.get(fiscal.id);
    const active = (await login(fiscal).expect(200)).body.data.token;
    await request(app)
      .post('/api/auth/logout')
      .set('Authorization', 'Bearer ' + first)
      .expect(204);
    await request(app)
      .get('/api/me')
      .set('Authorization', 'Bearer ' + first)
      .expect(401);
    const known = await request(recovery)
      .post('/forgot-password')
      .send({ email: fiscal.email })
      .expect(202);
    const unknown = await request(recovery)
      .post('/forgot-password')
      .send({ email: 'unknown@test.local' })
      .expect(202);
    expect(known.body).toEqual(unknown.body);
    const resetLink = new URL((await email).link);
    const token = new URLSearchParams(resetLink.hash.slice(1)).get('token');
    const replacement = 'new-test-password-only';
    await request(recovery)
      .post('/reset-password')
      .send({ token, password: replacement })
      .expect(204);
    await request(recovery)
      .post('/reset-password')
      .send({ token, password: replacement })
      .expect(422);
    await request(app)
      .get('/api/me')
      .set('Authorization', 'Bearer ' + active)
      .expect(401);
    await login(fiscal, replacement).expect(200);
  }, 60000);

  it('limita tentativas de login', async () => {
    await db.authThrottle.deleteMany();
    for (let index = 0; index < 12; index += 1)
      await request(app).post('/api/auth/login').send({}).expect(422);
    const result = await request(app).post('/api/auth/login').send({}).expect(429);
    expect(Number(result.headers['retry-after'])).toBeGreaterThan(0);
  }, 60000);
});
