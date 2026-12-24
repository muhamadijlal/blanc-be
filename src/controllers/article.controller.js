import * as articleService from "../services/article.service.js";
import { created, noContent, ok } from "../utils/response.js";

// ----- Publik (pembaca) -----

export async function listPublic(req, res) {
  const { items, meta } = await articleService.list(req.valid.query, { publicOnly: true });
  ok(res, items, meta);
}

export async function getPublic(req, res) {
  ok(res, await articleService.getPublishedBySlug(req.valid.params.slug));
}

export async function addView(req, res) {
  await articleService.addView(req.valid.params.slug);
  noContent(res);
}

// ----- Admin (perlu login) -----

export async function listAdmin(req, res) {
  const { items, meta } = await articleService.list(req.valid.query, { publicOnly: false });
  ok(res, items, meta);
}

export async function getAdmin(req, res) {
  ok(res, await articleService.getById(req.valid.params.id));
}

export async function create(req, res) {
  created(res, await articleService.create(req.valid.body));
}

export async function update(req, res) {
  ok(res, await articleService.update(req.valid.params.id, req.valid.body));
}

export async function remove(req, res) {
  await articleService.remove(req.valid.params.id);
  noContent(res);
}
