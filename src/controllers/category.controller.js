import * as categoryService from "../services/category.service.js";
import { created, noContent, ok } from "../utils/response.js";

export async function list(_req, res) {
  ok(res, await categoryService.list());
}

export async function create(req, res) {
  created(res, await categoryService.create(req.valid.body));
}

export async function update(req, res) {
  ok(res, await categoryService.update(req.valid.params.id, req.valid.body));
}

export async function remove(req, res) {
  await categoryService.remove(req.valid.params.id);
  noContent(res);
}
