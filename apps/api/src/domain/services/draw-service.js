import { randomInt } from 'node:crypto';
import { AppError } from '../errors/app-error.js';
import { getComplianceIssues } from './compliance-service.js';

export function drawDailyScale(vehicles, options = {}) {
  const referenceDate = options.referenceDate ?? new Date();
  const nextIndex = options.nextIndex ?? ((upperBound) => randomInt(upperBound));
  const duplicatedIds = vehicles.filter(
    (vehicle, index) => vehicles.findIndex((item) => item.id === vehicle.id) !== index,
  );

  if (duplicatedIds.length > 0) {
    throw new AppError('A seleção contém veículos duplicados.', 422, 'DUPLICATED_VEHICLE');
  }

  const blocked = vehicles
    .map((vehicle) => ({ vehicle, issues: getComplianceIssues(vehicle, referenceDate) }))
    .filter(({ issues }) => issues.length > 0);

  if (blocked.length > 0) {
    throw new AppError(
      'Há motoristas ou veículos impedidos de participar do sorteio.',
      422,
      'COMPLIANCE_BLOCK',
      blocked.map(({ vehicle, issues }) => ({
        vehicleId: vehicle.id,
        driverName: vehicle.driver?.name,
        issues,
      })),
    );
  }

  const shuffled = [...vehicles];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const target = nextIndex(index + 1);
    [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
  }

  return shuffled.map((vehicle, index) => ({ position: index + 1, vehicle }));
}
