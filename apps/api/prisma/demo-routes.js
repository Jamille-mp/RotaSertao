export const demoDestinations = ['Buíque', 'Tupanatinga', 'Sertânia'];

export function addDemoRoutes(prisma) {
  return prisma.$transaction(
    demoDestinations.map((destination) =>
      prisma.route.upsert({
        where: { origin_destination: { origin: 'Arcoverde', destination } },
        create: { origin: 'Arcoverde', destination, feeAmount: 0 },
        update: {},
      }),
    ),
  );
}
