/**
 * Maakt de (productie)database leeg en zet de structuur opnieuw op.
 * Werkt voor elke database die via DATABASE_URL is ingesteld (PostgreSQL,
 * SQLite, ...). Draait daarna de demo-seed. Voor productie: gebruik
 * `npm run db:seed:prod` in plaats van de demo-seed.
 */
const { execSync } = require("child_process");

execSync("npx prisma db push --force-reset", { stdio: "inherit" });
execSync("npm run db:seed", { stdio: "inherit" });
