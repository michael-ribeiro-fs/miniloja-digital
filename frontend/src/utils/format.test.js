import {
  afterEach, beforeEach, describe, expect, it, vi,
} from 'vitest';
import { formatCountdown, formatDateTime, money } from './format';

const LIFETIME = 15 * 60 * 1000;
const NOW = new Date('2026-11-29T12:00:00.000Z');

describe('money', () => {
  it('converte centavos em reais no formato pt-BR', () => {
    const value = money(2990);
    expect(value).toContain('R$');
    expect(value).toContain('29,90');
  });

  it('formata zero', () => {
    expect(money(0)).toContain('0,00');
  });
});

describe('formatDateTime', () => {
  it('formata data e hora', () => {
    const value = formatDateTime('2026-11-29T12:34:00.000Z');
    expect(value).toMatch(/\d{2}\/\d{2}\/\d{4}/);
    expect(value).toMatch(/\d{2}:\d{2}/);
  });
});

describe('formatCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const orderAt = (msAgo) => ({ createdAt: new Date(NOW.getTime() - msAgo).toISOString() });

  it('mostra o prazo cheio para um pedido recém-criado', () => {
    expect(formatCountdown(orderAt(0), LIFETIME)).toBe('15:00');
  });

  it('desconta o tempo decorrido', () => {
    expect(formatCountdown(orderAt(60 * 1000), LIFETIME)).toBe('14:00');
    expect(formatCountdown(orderAt(14 * 60 * 1000), LIFETIME)).toBe('01:00');
  });

  it('zera o contador quando o prazo já passou', () => {
    expect(formatCountdown(orderAt(20 * 60 * 1000), LIFETIME)).toBe('00:00');
  });

  it('não devolve NaN com createdAt em string ISO (regressão)', () => {
    const value = formatCountdown({ createdAt: NOW.toISOString() }, LIFETIME);
    expect(value).not.toContain('NaN');
    expect(value).toMatch(/^\d{2}:\d{2}$/);
  });
});
