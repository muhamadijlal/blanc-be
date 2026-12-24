import { runMigrationCommand } from "../database/migrator.js";

// Dipanggil lewat npm script: db:migrate (up), db:rollback (down), db:fresh, db:status.
const command = process.argv[2] ?? "up";

try {
  await runMigrationCommand(command);
  console.log("Selesai.");
} catch (error) {
  console.error(`Gagal: ${error.message}`);
  process.exitCode = 1;
}
