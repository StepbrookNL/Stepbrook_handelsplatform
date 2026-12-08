const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const wachtwoord = await bcrypt.hash("welkom123", 10);

  await prisma.user.upsert({
    where: { email: "beheerder@bedrijf.nl" },
    update: {},
    create: {
      email: "beheerder@bedrijf.nl",
      name: "Beheerder",
      passwordHash: wachtwoord,
      role: "ADMIN",
    },
  });

  const houders = [
    { number: 1, name: "Jan Bakker", email: "jan@voorbeeld.nl" },
    { number: 2, name: "Sanne Jansen", email: "sanne@voorbeeld.nl" },
    { number: 3, name: "Piet de Vries", email: "piet@voorbeeld.nl" },
  ];

  const gebruikers = {};
  for (const houder of houders) {
    const bestaand = await prisma.user.findUnique({ where: { email: houder.email } });
    gebruikers[houder.number] =
      bestaand ??
      (await prisma.user.create({
        data: {
          email: houder.email,
          name: houder.name,
          passwordHash: wachtwoord,
          holderNumber: houder.number,
        },
      }));
  }

  const verdeling = { 1: [1, 2, 3, 4], 2: [5, 6, 7, 8], 3: [9, 10, 11, 12] };
  for (const [nummer, certificaten] of Object.entries(verdeling)) {
    for (const certNummer of certificaten) {
      await prisma.certificate.upsert({
        where: { number: certNummer },
        update: { ownerId: gebruikers[nummer].id },
        create: { number: certNummer, ownerId: gebruikers[nummer].id },
      });
    }
  }

  const bestaandeVeiling = await prisma.auction.findFirst();
  if (!bestaandeVeiling) {
    const nu = new Date();
    await prisma.auction.create({
      data: {
        title: "Eerste veiling",
        startAt: nu,
        deadlineAt: new Date(nu.getTime() + 7 * 24 * 60 * 60 * 1000),
        minPriceCents: 9000,
        maxPriceCents: 11000,
        status: "VOORBEREIDING",
      },
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
