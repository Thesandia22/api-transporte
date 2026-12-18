/**
 * Middleware central de erros.
 * Erros de validação do Zod chegam com status 400;
 * erros com `status` definido usam esse status;
 * todo o resto vira 500 sem vazar detalhes internos.
 */
export function errorHandler(err, _req, res, _next) {
  if (err?.name === 'ZodError') {
    return res.status(400).json({
      error: 'Dados inválidos',
      details: err.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  // Erros de violação de unicidade do PostgreSQL (ex.: e-mail ou placa já cadastrados)
  if (err?.code === '23505') {
    return res.status(409).json({
      error: 'Conflito: já existe um registro com esse valor único (e-mail ou placa).',
    });
  }

  const status = err?.status ?? 500;
  const message = status === 500 ? 'Erro interno do servidor' : err.message;
  console.error(err);
  return res.status(status).json({ error: message });
}

/** Erro 404 para rotas não encontradas. */
export function notFound(_req, res) {
  return res.status(404).json({ error: 'Rota não encontrada' });
}
