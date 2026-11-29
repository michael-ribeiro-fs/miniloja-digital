const {
  mapGatewayStatus,
  canTransition,
  isAllowedStatus,
} = require('../src/utils/orderStatus');

describe('mapGatewayStatus', () => {
  test.each([
    ['pending', 'pending'],
    ['approved', 'paid'],
    ['confirmed', 'paid'],
    ['captured', 'paid'],
    ['declined', 'failed'],
    ['failed', 'failed'],
    ['canceled', 'failed'],
    ['cancelled', 'failed'],
    ['expired', 'expired'],
    ['APPROVED', 'paid'],
    ['  approved  ', 'paid'],
    ['desconhecido', 'pending'],
    [undefined, 'pending'],
    [null, 'pending'],
  ])('%s -> %s', (gatewayStatus, expected) => {
    expect(mapGatewayStatus(gatewayStatus)).toBe(expected);
  });
});

describe('isAllowedStatus', () => {
  test('aceita os quatro status do domínio', () => {
    expect(['pending', 'paid', 'failed', 'expired'].every(isAllowedStatus)).toBe(true);
  });

  test('rejeita qualquer outro valor', () => {
    expect(isAllowedStatus('approved')).toBe(false);
    expect(isAllowedStatus('')).toBe(false);
    expect(isAllowedStatus(undefined)).toBe(false);
  });
});

describe('canTransition (R3/R4)', () => {
  test('pending avança para paid, failed e expired', () => {
    expect(canTransition('pending', 'paid')).toBe(true);
    expect(canTransition('pending', 'failed')).toBe(true);
    expect(canTransition('pending', 'expired')).toBe(true);
  });

  test('paid é final e não regride', () => {
    expect(canTransition('paid', 'failed')).toBe(false);
    expect(canTransition('paid', 'expired')).toBe(false);
    expect(canTransition('paid', 'paid')).toBe(false);
  });

  test('estados finais não voltam para pending', () => {
    expect(canTransition('expired', 'pending')).toBe(false);
    expect(canTransition('failed', 'paid')).toBe(false);
  });

  test('pending não é destino válido de simulação', () => {
    expect(canTransition('pending', 'pending')).toBe(false);
  });
});
