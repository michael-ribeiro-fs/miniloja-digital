const mongoose = require('mongoose');

const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 80;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_RULE = `Nome deve ter entre ${MIN_NAME_LENGTH} e ${MAX_NAME_LENGTH} caracteres`;

function validateOrder(req, res, next) {
  const body = req.body || {};
  const errors = {};
  const { productId } = body;
  let { name, email } = body;

  if (!productId) {
    errors.productId = 'productId é obrigatório';
  } else if (typeof productId !== 'string' || !mongoose.isValidObjectId(productId)) {
    errors.productId = 'productId inválido';
  }

  if (typeof name !== 'string') {
    errors.name = NAME_RULE;
  } else {
    name = name.trim();
    if (name.length < MIN_NAME_LENGTH || name.length > MAX_NAME_LENGTH) errors.name = NAME_RULE;
  }

  if (typeof email !== 'string') {
    errors.email = 'E-mail inválido';
  } else {
    email = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) errors.email = 'E-mail inválido';
  }

  if (Object.keys(errors).length) {
    return res.status(400).json({ message: 'Dados inválidos', fields: errors });
  }

  // Normaliza uma única vez: o controller não repete trim/lowercase.
  req.body = { productId, name, email };
  return next();
}

module.exports = validateOrder;
