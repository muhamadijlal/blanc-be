import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

/** Pasang di route yang hanya boleh diakses admin. Header: `Authorization: Bearer <token>` */
export function requireAuth(req, _res, next) {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    throw AppError.unauthorized("Token tidak ditemukan");
  }

  try {
    const payload = jwt.verify(token, env.jwt.secret);
    req.user = { id: payload.sub, email: payload.email };
    next();
  } catch {
    throw AppError.unauthorized("Token tidak valid atau sudah kedaluwarsa");
  }
}
