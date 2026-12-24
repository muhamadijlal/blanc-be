import bcrypt from "bcryptjs";
import { pool, query } from "../config/database.js";

// Mengisi data awal: akun admin dan kategori. Aman dijalankan berulang.
const categories = [
  ["desain", "Desain"],
  ["refleksi", "Refleksi"],
  ["produktivitas", "Produktivitas"],
  ["teknologi", "Teknologi"],
  ["perjalanan", "Perjalanan"],
  ["ide", "Ide"],
  ["buku", "Buku"],
];

// Akun admin awal. Disimpan ke tabel users (kata sandi di-hash dulu).
// Ganti nilainya di sini sebelum deploy, lalu jalankan ulang `npm run db:seed`.
const admin = {
  name: "Muhammad",
  email: "demo@blanc.id",
  password: "blanc123",
};

const passwordHash = await bcrypt.hash(admin.password, 10);
await query(
  `INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)
   ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash)`,
  [admin.name, admin.email, passwordHash],
);

for (const [slug, name] of categories) {
  await query("INSERT INTO categories (slug, name) VALUES (?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name)", [slug, name]);
}

console.log(`Seed selesai. Admin: ${admin.email}, ${categories.length} kategori.`);
await pool.end();
