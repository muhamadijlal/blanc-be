import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { pool } from "../config/database.js";

// Menjalankan file di database/seeders berurutan.
//   npm run db:seed                 -> semua seeder
//   npm run db:seed -- categories   -> hanya seeder yang namanya mengandung "categories"
// Seeder ditulis agar aman diulang (INSERT ... ON DUPLICATE KEY UPDATE).

const SEEDERS_DIR = new URL("../../database/seeders/", import.meta.url);
const filter = process.argv[2];

try {
  const files = (await readdir(fileURLToPath(SEEDERS_DIR)))
    .filter((file) => file.endsWith(".js") && (!filter || file.includes(filter)))
    .sort();

  if (files.length === 0) throw new Error(`Seeder${filter ? ` "${filter}"` : ""} tidak ditemukan`);

  for (const file of files) {
    console.log(`seeding ${file}`);
    const seeder = await import(new URL(file, SEEDERS_DIR));
    await seeder.run(pool);
  }
  console.log("Selesai.");
} catch (error) {
  console.error(`Gagal: ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
