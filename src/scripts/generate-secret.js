import { randomBytes } from "node:crypto";
import { copyFile, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";

// Membuat JWT_SECRET acak dan langsung menuliskannya ke file .env.
//   npm run key:generate

const ENV_PATH = new URL("../../.env", import.meta.url);
const EXAMPLE_PATH = new URL("../../.env.example", import.meta.url);

try {
  // Belum punya .env? Salin dari .env.example dulu.
  if (!existsSync(ENV_PATH)) {
    await copyFile(EXAMPLE_PATH, ENV_PATH);
    console.log("File .env belum ada, dibuat dari .env.example.");
  }

  const secret = randomBytes(48).toString("base64url"); // 64 karakter acak
  const line = `JWT_SECRET=${secret}`;
  const content = await readFile(ENV_PATH, "utf8");

  const updated = /^JWT_SECRET=.*$/m.test(content)
    ? content.replace(/^JWT_SECRET=.*$/m, line) // ganti yang lama
    : `${content.trimEnd()}\n${line}\n`; //        belum ada: tambahkan di akhir

  await writeFile(ENV_PATH, updated);
  console.log("JWT_SECRET baru sudah ditulis ke .env.");
  console.log("Catatan: semua sesi login yang aktif jadi tidak berlaku. Restart server lalu login ulang.");
} catch (error) {
  console.error(`Gagal: ${error.message}`);
  process.exitCode = 1;
}
