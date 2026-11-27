/* ==========================================================================
   SERVIÇO DE API — MOCK TEMPORÁRIO
   --------------------------------------------------------------------------
   Endpoints previstos (backend, conforme planejamento):
     GET  /api/products
     POST /api/orders         body: { productId, name, email }
     GET  /api/orders/:id
     GET  /api/orders/:id?email=...
   Quando o backend estiver pronto, troque o corpo de cada função por um
   fetch. Os formatos de retorno abaixo já espelham o contrato da API.
   ========================================================================== */

const STORAGE_KEY = "miniloja:orders";
export const PIX_LIFETIME = 15 * 60 * 1000;

export const STATUS_TEXT = {
  pending: "Aguardando pagamento",
  paid: "Pagamento confirmado",
  failed: "Pagamento recusado",
  expired: "Pix expirado. Gere um novo",
};

const PRODUCTS = [
  {
    id: "guia-produtividade",
    name: "Guia Prático de Produtividade",
    type: "E-book",
    priceCents: 2990,
    active: true,
    description:
      "Estratégias práticas para organizar tarefas diárias e manter o foco.",
    cover: "linear-gradient(135deg, #0f3d24 0%, #286a44 100%)",
  },
  {
    id: "planilha-financeira",
    name: "Planilha de Controle Financeiro",
    type: "Planilha",
    priceCents: 1990,
    active: true,
    description: "Organize receitas e despesas em uma planilha simples.",
    cover: "linear-gradient(135deg, #7a5200 0%, #b68328 100%)",
  },
  {
    id: "intro-marketing",
    name: "Introdução ao Marketing Digital",
    type: "Mini-curso",
    priceCents: 4990,
    active: true,
    description: "Fundamentos do marketing digital em aulas diretas.",
    cover: "linear-gradient(135deg, #1e3a5f 0%, #0ea5e9 100%)",
  },
];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function readOrders() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function writeOrders(orders) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch {
    /* fallback: ignora */
  }
}

export async function listProducts() {
  await wait(250);
  return PRODUCTS.filter((p) => p.active);
}

export function getProduct(id) {
  return PRODUCTS.find((p) => p.id === id && p.active) || null;
}

export async function createOrder({ productId, name, email }) {
  await wait(500);
  const product = getProduct(productId);
  if (!product) throw new Error("Produto não encontrado ou indisponível.");

  const id = "MLD-" + Math.random().toString(16).slice(2, 10).toUpperCase();
  const order = {
    id,
    productId: product.id,
    productName: product.name,
    amountCents: product.priceCents,
    customerName: name.trim(),
    customerEmail: email.trim().toLowerCase(),
    status: "pending",
    createdAt: Date.now(),
    pixCode:
      "00020101021226MINILOJA" +
      id +
      "5303986540" +
      product.priceCents +
      "5802BR5913MINILOJA TESTE6009SAO PAULO6304TEST",
  };

  const orders = readOrders();
  orders[id] = order;
  writeOrders(orders);
  return order;
}

export function getOrder(id) {
  const orders = readOrders();
  const order = orders[id];
  if (!order) return null;
  if (
    order.status === "pending" &&
    Date.now() > order.createdAt + PIX_LIFETIME
  ) {
    order.status = "expired";
    orders[id] = order;
    writeOrders(orders);
  }
  return order;
}

export function setGatewayStatus(id, status) {
  const orders = readOrders();
  const order = orders[id];
  if (!order || order.status !== "pending") return order;
  order.status = status;
  orders[id] = order;
  writeOrders(orders);
  return order;
}

export function findOrder(id, email) {
  const order = getOrder(id.trim().toUpperCase());
  return order && order.customerEmail === email.trim().toLowerCase()
    ? order
    : null;
}
