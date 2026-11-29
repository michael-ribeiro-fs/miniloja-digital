/**
 * Gateway simulado. Substitui a integração real (Pagsmile/Juntos Se Faz)
 * que não pôde ser concluída. O contrato espelha o que o backend esperaria
 * de um gateway real: createPix() e setStatus() para sandbox.
 */

function createPix(order) {
  // Simula a geração de um código Pix Copia e Cola
  const fakePix =
    "00020101021226MINILOJA" +
    order._id.toString().slice(-8).toUpperCase() +
    "5303986540" +
    order.amountCents +
    "5802BR5913MINILOJA TESTE6009SAO PAULO6304TEST";

  return {
    tradeNo: "MOCK-" + order._id.toString().slice(-8),
    pixCode: fakePix,
  };
}

// Simula a mudança de status que o gateway faria via webhook
function setStatus(order, status) {
  if (!["pending", "paid", "failed", "expired"].includes(status)) {
    throw new Error("Status inválido");
  }
  return { ...order.toObject(), status };
}

module.exports = { createPix, setStatus };
