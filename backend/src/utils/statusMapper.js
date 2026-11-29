const MAP = {
  PENDING: "pending",
  PAID: "paid",
  FAILED: "failed",
  EXPIRED: "expired",
};

function mapGatewayStatus(gatewayStatus) {
  return MAP[gatewayStatus] || "pending";
}

module.exports = { mapGatewayStatus };
