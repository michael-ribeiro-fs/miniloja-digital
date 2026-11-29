/**
 * Porta de pagamentos da aplicação: o resto do sistema conhece apenas
 * este contrato. A conversa HTTP vive em juntosSefazClient.js.
 *
 * Modo real: Juntos Se Faz (PIX, staging) quando JUNTOS_SEFAZ_TOKEN existe.
 * Modo mock: fallback determinístico (testes ou ausência de token).
 */

const { createPixPayment, runPixAction } = require('./juntosSefazClient');
const {
  ALLOWED_STATUSES,
  STATUS_TO_GATEWAY_ACTION,
  mapGatewayStatus,
} = require('../utils/orderStatus');

const MOCK_ORDER_ID_LENGTH = 8;

function isMockMode() {
  if (process.env.PAYMENTS_MODE === 'mock') return true;
  return !process.env.JUNTOS_SEFAZ_TOKEN;
}

function getGatewayMode() {
  return isMockMode() ? 'mock' : 'juntos-sefaz';
}

function buildMockPixCode(order) {
  const suffix = order._id.toString().slice(-MOCK_ORDER_ID_LENGTH).toUpperCase();
  return [
    '00020101021226MINILOJA',
    suffix,
    '5303986540',
    order.amountCents,
    '5802BR5913MINILOJA TESTE6009SAO PAULO6304TEST',
  ].join('');
}

async function createPix(order) {
  if (isMockMode()) {
    return {
      tradeNo: `MOCK-${order._id.toString().slice(-MOCK_ORDER_ID_LENGTH)}`,
      pixCode: buildMockPixCode(order),
      gatewayStatus: 'pending',
      simulated: true,
    };
  }

  const payment = await createPixPayment({
    amountCents: order.amountCents,
    reference: order._id.toString(),
  });

  if (!payment || !payment.pix_code) {
    const error = new Error('Gateway não retornou o código Pix');
    error.status = 502;
    throw error;
  }

  return {
    tradeNo: payment.id,
    pixCode: payment.pix_code,
    gatewayStatus: payment.status || 'pending',
    simulated: payment.simulated !== false,
  };
}

async function requestStatusChange(order, nextStatus) {
  if (!ALLOWED_STATUSES.includes(nextStatus)) {
    const error = new Error('Status inválido');
    error.status = 400;
    throw error;
  }

  const action = STATUS_TO_GATEWAY_ACTION[nextStatus];
  if (!action) {
    const error = new Error('Transição de status não permitida');
    error.status = 400;
    throw error;
  }

  if (isMockMode()) {
    return { status: nextStatus, gatewayStatus: nextStatus, simulated: true };
  }

  if (!order.gatewayTradeNo) {
    const error = new Error('Pedido sem transação no gateway');
    error.status = 409;
    throw error;
  }

  const payment = await runPixAction(order.gatewayTradeNo, action);

  return {
    status: mapGatewayStatus(payment.status),
    gatewayStatus: payment.status,
    simulated: payment.simulated !== false,
  };
}

module.exports = {
  createPix,
  requestStatusChange,
  getGatewayMode,
  isMockMode,
};
