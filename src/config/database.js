import mysql from "mysql2/promise";
import { env } from "./env.js";

// Pool = kumpulan koneksi yang dipakai bergantian, lebih efisien daripada membuka koneksi tiap request.
export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.name,
  connectionLimit: 10,
  dateStrings: true, // kolom DATE dikembalikan sebagai teks "2026-12-07", bukan objek Date
  charset: "utf8mb4",
});

/** Jalankan query dan kembalikan baris hasilnya. Selalu pakai tanda `?` untuk nilai (anti SQL injection). */
export async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}
