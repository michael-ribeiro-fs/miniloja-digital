const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const PIX_LIFETIME = 15 * 60 * 1000;
export const STATUS_TEXT = {
  pending: 'Aguardando pagamento',
  paid: 'Pagamento confirmado',
  failed: 'Pagamento recusado',
  expired: 'Pix expirado. Gere um novo',
};

const normalize = (obj) => (obj && !obj.id ? { ...obj, id: obj._id } : obj);

async function req(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || 'Erro na requisição');
    err.status = res.status;
    err.fields = data.fields;
    throw err;
  }
  return data;
}

export async function listProducts() {
  const data = await req('/api/products');
  return data.map(normalize);
}

export async function getProductById(id) {
  const products = await listProducts();
  return products.find((p) => p.id === id) || null;
}

export async function createOrder({ productId, name, email }) {
  const data = await req('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ productId, name, email }),
  });
  return normalize(data);
}

export async function getOrder(id, email) {
  try {
    const query = email ? `?email=${encodeURIComponent(email)}` : '';
    const data = await req(`/api/orders/${encodeURIComponent(id)}${query}`);
    return normalize(data);
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

export async function setGatewayStatus(id, status) {
  const data = await req(
    `/api/orders/${encodeURIComponent(id)}/sandbox-status`,
    {
      method: 'POST',
      body: JSON.stringify({ status }),
    },
  );
  return normalize(data);
}

export async function findOrder(id, email) {
  try {
    const data = await req(
      `/api/orders/${encodeURIComponent(id)}?email=${encodeURIComponent(email)}`,
    );
    return normalize(data);
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}
