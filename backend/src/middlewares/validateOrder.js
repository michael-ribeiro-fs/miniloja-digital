function validateOrder(req, res, next) {
  const { productId, name, email } = req.body;
  const errors = {};

  if (!productId) errors.productId = 'productId é obrigatório';
  if (!name || name.trim().length < 2 || name.trim().length > 80) {
    errors.name = 'Nome deve ter entre 2 e 80 caracteres';
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = 'E-mail inválido';
  }

  if (Object.keys(errors).length) {
    return res.status(400).json({ message: 'Dados inválidos', fields: errors });
  }

  return next();
}

module.exports = validateOrder;
