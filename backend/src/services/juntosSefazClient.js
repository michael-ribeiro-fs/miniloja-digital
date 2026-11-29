/**
 * Cliente HTTP do gateway Juntos Se Faz (API REST v1, ambiente staging).
 * Única camada que fala com a rede: centraliza autenticação, timeout e
 * tradução das falhas do gateway para os nossos códigos HTTP.
 *
 * Doc: https://www.juntosefaz.com.br/gateway/docs
 * - Autenticação: Authorization: Bearer <token>
 * - Limite: 120 requisições por minuto por IP
 * - Staging é simulado e não persiste dados
 */

const DEFAULT_BASE_URL = 'https://www.juntosefaz.com.br/gateway/api/v1';
const DEFAULT_TIMEOUT_MS = 8000;
const RATE_LIMIT_RETRY_AFTER = 60;

class GatewayError extends Error {
  constructor(message, { httpStatus = 0, code = '' } = {}) {
    super(message);
    this.name = 'GatewayError';
    this.httpStatus = httpStatus;
    this.code = code;
  }
}

/**
 * Converte a falha do gateway no erro que a nossa API devolve.
 * Nada de repassar `invalid_token` para o cliente final: é problema nosso.
 */
function buildError(httpStatus, payload) {
  const code = (payload && payload.error) || '';
  const error = new GatewayError(`Gateway respondeu HTTP ${httpStatus}`, { httpStatus, code });

  if (httpStatus === 401) {
    error.message = 'Credenciais do gateway inválidas';
    error.status = 502;
    return error;
  }
  if (httpStatus === 429) {
    error.message = 'Limite de requisições do gateway excedido';
    error.status = 503;
    error.retryAfter = RATE_LIMIT_RETRY_AFTER;
    return error;
  }
  error.status = 502;
  return error;
}

async function request(path, { method = 'GET', body } = {}) {
  const token = process.env.JUNTOS_SEFAZ_TOKEN;
  if (!token) {
    const error = new GatewayError('Token do gateway não configurado');
    error.status = 502;
    throw error;
  }

  const baseUrl = (process.env.JUNTOS_SEFAZ_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, '');
  const timeoutMs = Number(process.env.GATEWAY_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;
  const signal = typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(timeoutMs)
    : undefined;

  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch {
    const error = new GatewayError('Gateway não respondeu a tempo');
    error.status = 504;
    throw error;
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw buildError(response.status, payload);
  return payload;
}

// POST /pix -> 201 { id, status, pix_code, simulated }
function createPixPayment({ amountCents, reference }) {
  const amount = Number((amountCents / 100).toFixed(2));
  return request('/pix', {
    method: 'POST',
    body: {
      amount,
      currency: 'BRL',
      reference,
      method: 'pix',
    },
  });
}

// POST /pix/:id/{approve|decline|expire} -> 200 { id, status }
function runPixAction(tradeNo, action) {
  return request(`/pix/${encodeURIComponent(tradeNo)}/${action}`, {
    method: 'POST',
    body: { reason: 'sandbox-miniloja' },
  });
}

module.exports = {
  createPixPayment,
  runPixAction,
  GatewayError,
};
