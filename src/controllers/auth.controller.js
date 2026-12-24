import { env, isProduction } from "../config/env.js";
import * as authService from "../services/auth.service.js";
import { noContent, ok } from "../utils/response.js";

// Controller hanya: ambil data request -> panggil service -> kirim respons.
// Aturan bisnis dan query database ada di service.

const REFRESH_COOKIE = "refreshToken";

// httpOnly = tidak bisa dibaca JavaScript di browser (aman dari XSS).
// path dibatasi agar cookie hanya terkirim ke endpoint /api/auth.
const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  path: "/api/auth",
};

/** Simpan refresh token di cookie, lalu kirim sisanya (access token + user) di body. */
function respondWithTokens(res, { refreshToken, ...rest }) {
  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...cookieOptions,
    maxAge: env.jwt.refreshDays * 24 * 60 * 60 * 1000,
  });
  ok(res, rest);
}

export async function login(req, res) {
  respondWithTokens(res, await authService.login(req.valid.body));
}

export async function refresh(req, res) {
  try {
    respondWithTokens(res, await authService.refresh(req.cookies[REFRESH_COOKIE]));
  } catch (err) {
    res.clearCookie(REFRESH_COOKIE, cookieOptions); // token tidak berguna lagi, hapus dari browser
    throw err;
  }
}

export async function logout(req, res) {
  await authService.logout(req.cookies[REFRESH_COOKIE]);
  res.clearCookie(REFRESH_COOKIE, cookieOptions);
  noContent(res);
}

export async function me(req, res) {
  ok(res, await authService.getProfile(req.user.id));
}
