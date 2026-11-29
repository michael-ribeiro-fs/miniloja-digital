function errorHandler(err, req, res, _next) {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({
    message:
      process.env.NODE_ENV === 'production'
        ? 'Erro interno do servidor'
        : err.message,
  });
}

module.exports = errorHandler;
