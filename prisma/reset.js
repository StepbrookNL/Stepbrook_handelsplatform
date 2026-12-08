const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const dbPath = path.join(__dirname, "dev.db");
try {
  fs.unlinkSync(dbPath);
  console.log("Oude database verwijderd.");
} catch {
  // geen bestaande database
}
execSync("npx prisma db push", { stdio: "inherit" });
execSync("npm run db:seed", { stdio: "inherit" });
