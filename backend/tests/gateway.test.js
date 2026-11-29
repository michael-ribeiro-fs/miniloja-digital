jest.mock('../src/services/juntosSefazClient', () => ({
  createPixPayment: jest.fn(),
  runPixAction: jest.fn(),
}));

const request = require('supertest');
const app = require('../src/app');
const client = require('../src/services/juntosSefazClient');
const Product = require('../src/models/Product');
const Order = require('../src/models/Order');

const PIX_ID = 'pix_0123456789abcdef';
const PIX_CODE = 'SIMULATED_PIX_NOT_PAYABLE_pix_0123456789abcdef';
const CUSTOMER = { name: 'Michael Ribeiro', email: 'michael@example.com' };

describe('Integração com o gateway Juntos Se Faz', () => {
  let product;
  let previousToken;
  let previousMode;
  let previousSandbox;

  beforeEach(async () => {
    previousToken = process.env.JUNTOS_SEFAZ_TOKEN;
    previousMode = process.env.PAYMENTS_MODE;
    previousSandbox = process.env.ALLOW_SANDBOX;

    // Sai do modo mock e simula token presente.
    delete process.env.PAYMENTS_MODE;
    delete process.env.ALLOW_SANDBOX;
    process.env.JUNTOS_SEFAZ_TOKEN = 'token-de-teste';

    jest.clearAllMocks();

    product = await Product.create({
      name: 'Produto Teste',
      type: 'E-book',
      description: 'Descrição teste',
      priceCents: 2990,
      active: true,
      cover: 'linear-gradient(135deg, #000, #fff)',
    });
  });

  afterEach(() => {
    if (previousToken === undefined) delete process.env.JUNTOS_SEFAZ_TOKEN;
    else process.env.JUNTOS_SEFAZ_TOKEN = previousToken;

    if (previousMode === undefined) delete process.env.PAYMENTS_MODE;
    else process.env.PAYMENTS_MODE = previousMode;

    if (previousSandbox === undefined) delete process.env.ALLOW_SANDBOX;
    else process.env.ALLOW_SANDBOX = previousSandbox;
  });

  beforeAll(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  test('cria pedido com os dados devolvidos pelo gateway', async () => {
    client.createPixPayment.mockResolvedValue({
      id: PIX_ID,
      status: 'pending',
      pix_code: PIX_CODE,
      simulated: true,
    });

    const res = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), ...CUSTOMER });

    expect(res.status).toBe(201);
    expect(res.body.pixCode).toBe(PIX_CODE);
    expect(res.body.gatewayTradeNo).toBe(PIX_ID);
    expect(res.body.gatewayStatus).toBe('pending');
    expect(client.createPixPayment).toHaveBeenCalledWith({
      amountCents: 2990,
      reference: res.body._id,
    });
  });

  test('gateway indisponível na criação responde 502 e não persiste pedido', async () => {
    const gatewayError = new Error('Credenciais do gateway inválidas');
    gatewayError.status = 502;
    client.createPixPayment.mockRejectedValue(gatewayError);

    const res = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), ...CUSTOMER });

    expect(res.status).toBe(502);
    expect(await Order.countDocuments()).toBe(0);
  });

  test('gateway sem pix_code responde 502', async () => {
    client.createPixPayment.mockResolvedValue({ id: PIX_ID, status: 'pending' });

    const res = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), ...CUSTOMER });

    expect(res.status).toBe(502);
    expect(await Order.countDocuments()).toBe(0);
  });

  test('sandbox paid chama approve e grava o status devolvido pelo gateway', async () => {
    client.createPixPayment.mockResolvedValue({
      id: PIX_ID,
      status: 'pending',
      pix_code: PIX_CODE,
    });
    client.runPixAction.mockResolvedValue({ id: PIX_ID, status: 'approved', simulated: true });

    const created = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), ...CUSTOMER });

    const res = await request(app)
      .post(`/api/orders/${created.body._id}/sandbox-status`)
      .send({ status: 'paid' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('paid');
    expect(res.body.gatewayStatus).toBe('approved');
    expect(client.runPixAction).toHaveBeenCalledWith(PIX_ID, 'approve');
  });

  test('gateway recusando a ação responde 502 e mantém o pedido intacto', async () => {
    client.createPixPayment.mockResolvedValue({
      id: PIX_ID,
      status: 'pending',
      pix_code: PIX_CODE,
    });
    const gatewayError = new Error('Gateway respondeu HTTP 503');
    gatewayError.status = 502;
    client.runPixAction.mockRejectedValue(gatewayError);

    const created = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), ...CUSTOMER });

    const res = await request(app)
      .post(`/api/orders/${created.body._id}/sandbox-status`)
      .send({ status: 'paid' });

    expect(res.status).toBe(502);

    const stored = await Order.findById(created.body._id);
    expect(stored.status).toBe('pending');
  });

  test('status inválido responde 400 sem chamar o gateway', async () => {
    client.createPixPayment.mockResolvedValue({
      id: PIX_ID,
      status: 'pending',
      pix_code: PIX_CODE,
    });

    const created = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), ...CUSTOMER });

    const res = await request(app)
      .post(`/api/orders/${created.body._id}/sandbox-status`)
      .send({ status: 'banana' });

    expect(res.status).toBe(400);
    expect(client.runPixAction).not.toHaveBeenCalled();
  });

  test('ALLOW_SANDBOX=false bloqueia a rota com 403', async () => {
    client.createPixPayment.mockResolvedValue({
      id: PIX_ID,
      status: 'pending',
      pix_code: PIX_CODE,
    });
    process.env.ALLOW_SANDBOX = 'false';

    const created = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), ...CUSTOMER });

    const res = await request(app)
      .post(`/api/orders/${created.body._id}/sandbox-status`)
      .send({ status: 'paid' });

    expect(res.status).toBe(403);
    expect(client.runPixAction).not.toHaveBeenCalled();
  });
});
