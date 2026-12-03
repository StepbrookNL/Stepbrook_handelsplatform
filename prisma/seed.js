const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const wachtwoord = await bcrypt.hash("welkom123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "beheerder@bedrijf.nl" },
    update: {},
    create: {
      email: "beheerder@bedrijf.nl",
      name: "Beheerder",
      passwordHash: wachtwoord,
      role: "ADMIN",
    },
  });

  const jan = await prisma.user.upsert({
    where: { email: "jan@voorbeeld.nl" },
    update: {},
    create: { email: "jan@voorbeeld.nl", name: "Jan de Vries", passwordHash: wachtwoord },
  });

  const sanne = await prisma.user.upsert({
    where: { email: "sanne@voorbeeld.nl" },
    update: {},
    create: { email: "sanne@voorbeeld.nl", name: "Sanne Jansen", passwordHash: wachtwoord },
  });

  await prisma.certificate.upsert({
    where: { number: 1 },
    update: {},
    create: { number: 1, shares: 100, ownerId: admin.id },
  });
  await prisma.certificate.upsert({
    where: { number: 2 },
    update: {},
    create: { number: 2, shares: 100, ownerId: jan.id },
  });
  await prisma.certificate.upsert({
    where: { number: 3 },
    update: {},
    create: { number: 3, shares: 50, ownerId: sanne.id },
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
