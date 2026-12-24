import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { env } from "../config/env.js";

// Membuat database (bila belum ada) lalu menjalankan database/schema.sql.
const connection = await mysql.createConnection({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  multipleStatements: true,
});

const schema = await readFile(new URL("../../database/schema.sql", import.meta.url), "utf8");

await connection.query(`CREATE DATABASE IF NOT EXISTS \`${env.db.name}\` CHARACTER SET utf8mb4`);
await connection.query(`USE \`${env.db.name}\``);
await connection.query(schema);
await connection.end();

console.log(`Migrasi selesai: database "${env.db.name}" siap.`);
