import { describe, expect, it } from 'vitest';
import { drawDailyScale } from '../../src/domain/services/draw-service.js';

const validVehicle = (id) => ({
  id,
  status: 'ACTIVE',
  inspectionExpiresAt: '2030-01-01',
  driver: { name: `Motorista ${id}`, status: 'ACTIVE', cnhExpiresAt: '2030-01-01' },
});

describe('drawDailyScale', () => {
  it('gera posições únicas em menos de dois segundos', () => {
    const vehicles = Array.from({ length: 10 }, (_, index) => validVehicle(String(index + 1)));
    const startedAt = performance.now();
    const result = drawDailyScale(vehicles);

    expect(performance.now() - startedAt).toBeLessThan(2000);
    expect(new Set(result.map(({ position }) => position)).size).toBe(10);
    expect(new Set(result.map(({ vehicle }) => vehicle.id)).size).toBe(10);
  });

  it('bloqueia CNH vencida', () => {
    const vehicle = validVehicle('1');
    vehicle.driver.cnhExpiresAt = '2024-01-01';

    expect(() => drawDailyScale([vehicle], { referenceDate: new Date('2026-01-01') })).toThrow(
      'impedidos',
    );
  });

  it('bloqueia vistoria vencida', () => {
    const vehicle = validVehicle('1');
    vehicle.inspectionExpiresAt = '2024-01-01';

    expect(() => drawDailyScale([vehicle], { referenceDate: new Date('2026-01-01') })).toThrow(
      'impedidos',
    );
  });
});
