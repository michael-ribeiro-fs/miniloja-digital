const BODY_LIMIT_MESSAGE = 'Corpo da requisição excede o limite permitido';
const INVALID_JSON_MESSAGE = 'JSON inválido no corpo da requisição';
const INTERNAL_MESSAGE = 'Erro interno do servidor';

function errorHandler(err, req, res, _next) {
  const status = err.status || 500;

  if (status >= 500) console.error(err);
  else console.warn(`[${status}] ${req.method} ${req.originalUrl} - ${err.message}`);

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: BODY_LIMIT_MESSAGE });
  }

  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({ message: INVALID_JSON_MESSAGE });
  }

  // Só erro de servidor é mascarado; 4xx é mensagem segura e útil ao cliente.
  const message = status >= 500 && process.env.NODE_ENV === 'production'
    ? INTERNAL_MESSAGE
    : err.message;

  if (err.retryAfter) res.set('Retry-After', String(err.retryAfter));

  return res.status(status).json({ message });
}

module.exports = errorHandler;
