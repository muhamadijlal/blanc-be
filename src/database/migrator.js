import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import { env } from "../config/env.js";

// Menjalankan file di database/migrations berurutan (berdasarkan nama file) dan mencatat
// yang sudah dijalankan di tabel `migrations`, supaya tidak dijalankan dua kali.
// "batch" = satu kali `migrate`. Rollback membatalkan satu batch terakhir.

export const MIGRATIONS_DIR = new URL("../../database/migrations/", import.meta.url);

async function connect() {
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
  });
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${env.db.name}\` CHARACTER SET utf8mb4`);
  await connection.query(`USE \`${env.db.name}\``);
  await connection.query(`
    CREATE TABLE IF NOT EXISTS migrations (
      id     INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name   VARCHAR(255) NOT NULL UNIQUE,
      batch  INT UNSIGNED NOT NULL,
      run_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  return connection;
}

async function listFiles() {
  const files = await readdir(fileURLToPath(MIGRATIONS_DIR));
  return files.filter((file) => file.endsWith(".js")).sort();
}

const loadMigration = (file) => import(new URL(file, MIGRATIONS_DIR));

/** Jalankan semua migration yang belum pernah dijalankan. */
async function up(db) {
  const [done] = await db.query("SELECT name FROM migrations");
  const doneNames = new Set(done.map((row) => row.name));
  const pending = (await listFiles()).filter((file) => !doneNames.has(file));

  if (pending.length === 0) return console.log("Tidak ada migration baru.");

  const [[{ lastBatch }]] = await db.query("SELECT COALESCE(MAX(batch), 0) AS lastBatch FROM migrations");

  for (const file of pending) {
    const migration = await loadMigration(file);
    await migration.up(db);
    await db.query("INSERT INTO migrations (name, batch) VALUES (?, ?)", [file, lastBatch + 1]);
    console.log(`  migrated   ${file}`);
  }
}

/** Batalkan batch terakhir (urutan dibalik: yang terbaru dibatalkan lebih dulu). */
async function down(db) {
  const [[{ lastBatch }]] = await db.query("SELECT COALESCE(MAX(batch), 0) AS lastBatch FROM migrations");
  if (lastBatch === 0) return console.log("Tidak ada migration yang bisa dibatalkan.");

  const [rows] = await db.query("SELECT name FROM migrations WHERE batch = ? ORDER BY id DESC", [lastBatch]);

  for (const { name } of rows) {
    const migration = await loadMigration(name);
    await migration.down(db);
    await db.query("DELETE FROM migrations WHERE name = ?", [name]);
    console.log(`  rolled back ${name}`);
  }
}

/** Hapus SEMUA tabel lalu jalankan semua migration dari awal. Data hilang! */
async function fresh(db) {
  const [tables] = await db.query("SHOW TABLES");
  await db.query("SET FOREIGN_KEY_CHECKS = 0");
  for (const row of tables) {
    await db.query(`DROP TABLE IF EXISTS \`${Object.values(row)[0]}\``);
  }
  await db.query("SET FOREIGN_KEY_CHECKS = 1");
  console.log(`  ${tables.length} tabel dihapus`);

  await db.query(`
    CREATE TABLE migrations (
      id     INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name   VARCHAR(255) NOT NULL UNIQUE,
      batch  INT UNSIGNED NOT NULL,
      run_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await up(db);
}

/** Tampilkan daftar migration dan statusnya. */
async function status(db) {
  const [done] = await db.query("SELECT name, batch FROM migrations");
  const batches = new Map(done.map((row) => [row.name, row.batch]));

  for (const file of await listFiles()) {
    console.log(batches.has(file) ? `  [batch ${batches.get(file)}] ${file}` : `  [pending ] ${file}`);
  }
}

const commands = { up, down, fresh, status };

export async function runMigrationCommand(name) {
  const command = commands[name];
  if (!command) {
    throw new Error(`Perintah "${name}" tidak dikenal. Pilihan: ${Object.keys(commands).join(", ")}`);
  }

  const db = await connect();
  try {
    await command(db);
  } finally {
    await db.end();
  }
}
