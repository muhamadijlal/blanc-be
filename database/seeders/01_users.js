import bcrypt from "bcryptjs";

// Akun admin awal. Kata sandi di-hash dulu sebelum disimpan.
// Ganti nilainya di sini sebelum deploy, lalu jalankan ulang `npm run db:seed`.
const admin = {
  name: "Muhammad",
  email: "demo@blanc.id",
  password: "blanc123",
};

export async function run(db) {
  const passwordHash = await bcrypt.hash(admin.password, 10);
  await db.query(
    `INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash)`,
    [admin.name, admin.email, passwordHash],
  );
  console.log(`  admin: ${admin.email}`);
}
