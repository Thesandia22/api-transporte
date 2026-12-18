/**
 * Valida req.body contra um schema Zod.
 * Se for válido, substitui req.body pelo dado parseado;
 * se não, o erro segue para o errorHandler (400).
 */
export const validateBody = (schema) => (req, _res, next) => {
  try {
    req.body = schema.parse(req.body ?? {});
    next();
  } catch (err) {
    next(err);
  }
};
