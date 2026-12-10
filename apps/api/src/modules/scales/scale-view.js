const vehicleView = {
  id: true,
  driverId: true,
  plate: true,
  model: true,
  driver: { select: { name: true } },
};
export const scaleInclude = {
  route: { select: { id: true, origin: true, destination: true } },
  entries: { orderBy: { position: 'asc' }, include: { vehicle: { select: vehicleView } } },
};
