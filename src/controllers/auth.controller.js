import * as authService from "../services/auth.service.js";
import { ok } from "../utils/response.js";

// Controller hanya: ambil data request -> panggil service -> kirim respons.
// Aturan bisnis dan query database ada di service.

export async function login(req, res) {
  ok(res, await authService.login(req.valid.body));
}

export async function me(req, res) {
  ok(res, await authService.getProfile(req.user.id));
}
