import { AppError } from "../utils/AppError.js";

/**
 * Cek data request dengan skema zod sebelum sampai ke controller.
 *   validate(schema)           -> memeriksa req.body
 *   validate(schema, "query")  -> memeriksa req.query (juga "params")
 * Hasil yang sudah bersih tersedia di `req.valid[bagian]`.
 */
export const validate = (schema, source = "body") => (req, _res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    throw AppError.badRequest("Data yang dikirim tidak valid", details);
  }

  req.valid = { ...req.valid, [source]: result.data };
  next();
};
