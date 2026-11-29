import { describe, expect, it } from 'vitest';
import validateCustomer from './validators';

describe('validateCustomer', () => {
  it('aceita nome e e-mail válidos', () => {
    expect(validateCustomer('Michael Ribeiro', 'michael@example.com')).toEqual({});
  });

  it('aceita as bordas de 2 e 80 caracteres', () => {
    expect(validateCustomer('ab', 'm@e.com')).toEqual({});
    expect(validateCustomer('a'.repeat(80), 'm@e.com')).toEqual({});
  });

  it('rejeita nome com menos de 2 caracteres', () => {
    expect(validateCustomer(' M ', 'm@e.com')).toHaveProperty('name');
  });

  it('rejeita nome com mais de 80 caracteres', () => {
    expect(validateCustomer('a'.repeat(81), 'm@e.com')).toHaveProperty('name');
  });

  it('rejeita e-mail sem formato válido', () => {
    expect(validateCustomer('Michael', 'email-invalido')).toHaveProperty('email');
    expect(validateCustomer('Michael', 'a@b')).toHaveProperty('email');
    expect(validateCustomer('Michael', 'a b@c.com')).toHaveProperty('email');
  });

  it('ignora espaços nas pontas dos dois campos', () => {
    expect(validateCustomer('  Michael  ', '  michael@example.com  ')).toEqual({});
  });

  it('devolve os dois erros ao mesmo tempo', () => {
    const errors = validateCustomer('M', 'x');
    expect(errors).toHaveProperty('name');
    expect(errors).toHaveProperty('email');
  });
});
