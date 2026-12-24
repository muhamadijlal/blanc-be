import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { query } from "../config/database.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

// Hash palsu untuk menjaga waktu respons tetap sama saat email tidak ditemukan.
const DUMMY_HASH = bcrypt.hashSync("tidak-dipakai", 10);

// ---------- Token ----------

/** Access token: JWT berumur pendek, dikirim frontend di header Authorization. */
function createAccessToken(user) {
  return jwt.sign({ email: user.email }, env.jwt.secret, {
    subject: String(user.id),
    expiresIn: env.jwt.accessExpiresIn,
  });
}

// Di database hanya disimpan hash-nya; kalau database bocor, token asli tidak ikut bocor.
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

/** Refresh token: teks acak (bukan JWT), dipakai hanya untuk meminta access token baru. */
async function createRefreshToken(userId) {
  const token = crypto.randomBytes(48).toString("base64url");
  await query(
    "INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))",
    [userId, hashToken(token), env.jwt.refreshDays],
  );
  return token;
}

const revokeAllTokens = (userId) =>
  query("UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL", [userId]);

const toPublicUser = ({ id, name, email }) => ({ id, name, email });

async function issueTokens(user) {
  return {
    accessToken: createAccessToken(user),
    refreshToken: await createRefreshToken(user.id),
    user: toPublicUser(user),
  };
}

// ---------- Fitur ----------

export async function login({ email, password }) {
  const [user] = await query("SELECT id, name, email, password_hash FROM users WHERE email = ?", [email]);

  const passwordOk = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !passwordOk) {
    // Pesan sengaja sama untuk email salah maupun sandi salah, agar tidak membocorkan email mana yang terdaftar.
    throw AppError.unauthorized("Email atau kata sandi salah");
  }

  // Bersihkan refresh token lama yang sudah tidak berguna.
  await query(
    "DELETE FROM refresh_tokens WHERE user_id = ? AND (expires_at < NOW() OR revoked_at < DATE_SUB(NOW(), INTERVAL 1 DAY))",
    [user.id],
  );

  return issueTokens(user);
}

/**
 * Tukar refresh token dengan access token baru.
 * Refresh token ikut diganti (rotation): yang lama langsung tidak berlaku.
 */
export async function refresh(refreshToken) {
  if (!refreshToken) throw AppError.unauthorized("Refresh token tidak ditemukan");

  const [stored] = await query(
    "SELECT id, user_id, revoked_at, expires_at <= NOW() AS expired FROM refresh_tokens WHERE token_hash = ?",
    [hashToken(refreshToken)],
  );
  if (!stored) throw AppError.unauthorized("Refresh token tidak valid");

  // Token yang sudah dicabut dipakai lagi = kemungkinan dicuri. Cabut semua sesi pengguna ini.
  if (stored.revoked_at) {
    await revokeAllTokens(stored.user_id);
    throw AppError.unauthorized("Refresh token sudah dipakai, silakan login ulang");
  }
  if (stored.expired) throw AppError.unauthorized("Sesi berakhir, silakan login ulang");

  await query("UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = ?", [stored.id]);

  const [user] = await query("SELECT id, name, email FROM users WHERE id = ?", [stored.user_id]);
  if (!user) throw AppError.unauthorized("Pengguna tidak ditemukan");

  return issueTokens(user);
}

/** Logout: cabut refresh token. Aman dipanggil meski token sudah tidak ada. */
export async function logout(refreshToken) {
  if (!refreshToken) return;
  await query("UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL", [
    hashToken(refreshToken),
  ]);
}

export async function getProfile(userId) {
  const [user] = await query("SELECT id, name, email FROM users WHERE id = ?", [userId]);
  if (!user) throw AppError.notFound("Pengguna tidak ditemukan");
  return user;
}
