/**
 * Regras de status do pedido: tradução do vocabulário do gateway para o
 * vocabulário da aplicação e regra R3/R4 (só pending avança, paid é final).
 */

const ALLOWED_STATUSES = ['pending', 'paid', 'failed', 'expired'];

const GATEWAY_STATUS_MAP = {
  pending: 'pending',
  approved: 'paid',
  confirmed: 'paid',
  captured: 'paid',
  declined: 'failed',
  failed: 'failed',
  canceled: 'failed',
  cancelled: 'failed',
  expired: 'expired',
};

// Status interno -> ação equivalente no gateway Juntos Se Faz.
const STATUS_TO_GATEWAY_ACTION = {
  paid: 'approve',
  failed: 'decline',
  expired: 'expire',
};

function mapGatewayStatus(gatewayStatus) {
  const key = String(gatewayStatus || '').trim().toLowerCase();
  return GATEWAY_STATUS_MAP[key] || 'pending';
}

function isAllowedStatus(status) {
  return ALLOWED_STATUSES.includes(status);
}

/**
 * R3: pedido nasce pending e só avança para paid/failed/expired.
 * R4: paid é estado final, nunca regride.
 */
function canTransition(currentStatus, nextStatus) {
  if (!isAllowedStatus(nextStatus)) return false;
  if (nextStatus === 'pending') return false;
  return currentStatus === 'pending';
}

module.exports = {
  ALLOWED_STATUSES,
  GATEWAY_STATUS_MAP,
  STATUS_TO_GATEWAY_ACTION,
  mapGatewayStatus,
  isAllowedStatus,
  canTransition,
};
