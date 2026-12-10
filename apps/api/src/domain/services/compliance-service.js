export function getComplianceIssues(vehicle, referenceDate = new Date()) {
  const issues = [];
  const driver = vehicle.driver;

  if (!driver || driver.status !== 'ACTIVE') {
    issues.push('Motorista inativo ou bloqueado.');
  }

  if (driver && new Date(driver.cnhExpiresAt) < referenceDate) {
    issues.push('CNH vencida.');
  }

  if (vehicle.status !== 'ACTIVE') {
    issues.push('Veículo inativo ou bloqueado.');
  }

  if (new Date(vehicle.inspectionExpiresAt) < referenceDate) {
    issues.push('Vistoria veicular vencida.');
  }

  return issues;
}

export function isVehicleCompliant(vehicle, referenceDate = new Date()) {
  return getComplianceIssues(vehicle, referenceDate).length === 0;
}
