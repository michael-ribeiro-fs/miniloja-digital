import {
  afterEach, beforeEach, describe, expect, it, vi,
} from 'vitest';
import {
  createOrder, findOrder, getOrder, listProducts, setGatewayStatus,
} from './api';

const CUSTOMER = { name: 'Michael', email: 'm@e.com' };

const response = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: () => Promise.resolve(body),
});

describe('api', () => {
  const originalFetch = global.fetch;
  let fetchMock;

  beforeEach(() => {
    fetchMock = vi.fn();
    global.fetch = fetchMock;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('normaliza _id em id no catálogo', async () => {
    fetchMock.mockResolvedValue(response([{ _id: 'abc', name: 'Produto' }]));

    const products = await listProducts();

    expect(products[0].id).toBe('abc');
    expect(fetchMock.mock.calls[0][0]).toContain('/api/products');
  });

  it('envia nome e e-mail no POST de pedido', async () => {
    fetchMock.mockResolvedValue(response({ _id: 'o1', status: 'pending' }, 201));

    await createOrder({ productId: 'p1', ...CUSTOMER });

    const [, options] = fetchMock.mock.calls[0];
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({ productId: 'p1', ...CUSTOMER });
  });

  it('inclui o e-mail codificado na consulta do pedido', async () => {
    fetchMock.mockResolvedValue(response({ _id: 'o1', status: 'paid' }));

    await getOrder('o1', 'm@e.com');

    expect(fetchMock.mock.calls[0][0]).toContain('/api/orders/o1?email=m%40e.com');
  });

  it('omite a query quando não há e-mail', async () => {
    fetchMock.mockResolvedValue(response({ _id: 'o1' }));

    await getOrder('o1');

    expect(fetchMock.mock.calls[0][0]).toContain('/api/orders/o1');
    expect(fetchMock.mock.calls[0][0]).not.toContain('?');
  });

  it('devolve null em 404 (pedido inexistente)', async () => {
    fetchMock.mockResolvedValue(response({ message: 'Pedido não encontrado' }, 404));

    expect(await getOrder('o1', 'm@e.com')).toBeNull();
    expect(await findOrder('o1', 'm@e.com')).toBeNull();
  });

  it('propaga falha de servidor em vez de mascarar como não encontrado', async () => {
    fetchMock.mockResolvedValue(response({ message: 'Erro interno' }, 500));

    await expect(findOrder('o1', 'm@e.com')).rejects.toMatchObject({ status: 500 });
  });

  it('propaga os campos inválidos devolvidos na validação', async () => {
    fetchMock.mockResolvedValue(response({
      message: 'Dados inválidos',
      fields: { email: 'E-mail inválido' },
    }, 400));

    await expect(createOrder({ productId: 'p1', name: 'Michael', email: 'x' }))
      .rejects.toMatchObject({ status: 400, fields: { email: 'E-mail inválido' } });
  });

  it('envia o status desejado na rota de sandbox', async () => {
    fetchMock.mockResolvedValue(response({ _id: 'o1', status: 'paid' }));

    const order = await setGatewayStatus('o1', 'paid');

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/api/orders/o1/sandbox-status');
    expect(JSON.parse(options.body)).toEqual({ status: 'paid' });
    expect(order.status).toBe('paid');
  });
});
