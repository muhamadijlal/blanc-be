import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { query } from "../config/database.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

// Hash palsu untuk menjaga waktu respons tetap sama saat email tidak ditemukan.
const DUMMY_HASH = bcrypt.hashSync("tidak-dipakai", 10);

export async function login({ email, password }) {
  const [user] = await query("SELECT id, name, email, password_hash FROM users WHERE email = ?", [email]);

  const passwordOk = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !passwordOk) {
    // Pesan sengaja sama untuk email salah maupun sandi salah, agar tidak membocorkan email mana yang terdaftar.
    throw AppError.unauthorized("Email atau kata sandi salah");
  }

  const token = jwt.sign({ email: user.email }, env.jwt.secret, {
    subject: String(user.id),
    expiresIn: env.jwt.expiresIn,
  });

  return { token, user: { id: user.id, name: user.name, email: user.email } };
}

export async function getProfile(userId) {
  const [user] = await query("SELECT id, name, email FROM users WHERE id = ?", [userId]);
  if (!user) throw AppError.notFound("Pengguna tidak ditemukan");
  return user;
}
