/**
 * Productie-seed: maakt uitsluitend de beheerder aan.
 *
 * Gebruik (tegen de productiedatabase, bijv. Neon):
 *   DATABASE_URL="postgresql://..." ADMIN_EMAIL="...@stepbrook.nl" \
 *     ADMIN_NAME="Beheerder" ADMIN_PASSWORD="<sterk wachtwoord>" npm run db:seed:prod
 *
 * Vereist een database waarop `npx prisma db push` al is uitgevoerd.
 * Voor de demo/demodata gebruik je `npm run db:reset`.
 */
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

const email = process.env.ADMIN_EMAIL;
const naam = process.env.ADMIN_NAME || "Beheerder";
const wachtwoord = process.env.ADMIN_PASSWORD;

function stopMetFout(bericht) {
  console.error(`FOUT: ${bericht}`);
  process.exit(1);
}

async function main() {
  if (!email || !email.includes("@")) {
    stopMetFout("Stel ADMIN_EMAIL in op een geldig e-mailadres.");
  }
  if (!wachtwoord || wachtwoord.length < 12) {
    stopMetFout("Stel ADMIN_PASSWORD in op een wachtwoord van minimaal 12 tekens.");
  }
  if (wachtwoord.toLowerCase().includes("welkom") || wachtwoord === "welkom123") {
    stopMetFout("Gebruik niet het demo-wachtwoord.");
  }

  const wachtwoordHash = await bcrypt.hash(wachtwoord, 12);

  const bestaand = await prisma.user.findUnique({ where: { email } });
  if (bestaand) {
    await prisma.user.update({
      where: { email },
      data: { passwordHash: wachtwoordHash, role: "ADMIN", name: naam },
    });
    console.log(`Bestaande gebruiker ${email} is bijgewerkt tot beheerder.`);
    return;
  }

  await prisma.user.create({
    data: {
      email,
      name: naam,
      passwordHash: wachtwoordHash,
      role: "ADMIN",
    },
  });
  console.log(`Beheerder ${email} is aangemaakt.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
