function validateCustomer(name, email) {
  const errors = {};
  const cleanName = name.trim();

  if (cleanName.length < 2 || cleanName.length > 80) {
    errors.name = 'Informe um nome com 2 a 80 caracteres.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = 'Informe um e-mail válido.';
  }

  return errors;
}

export default validateCustomer;
