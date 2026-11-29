const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const Product = require('../src/models/Product');
const Order = require('../src/models/Order');

const CUSTOMER = { name: 'Michael Ribeiro', email: 'michael@example.com' };

describe('API crítica', () => {
  let product;

  beforeEach(async () => {
    product = await Product.create({
      name: 'Produto Teste',
      type: 'E-book',
      description: 'Descrição teste',
      priceCents: 2990,
      active: true,
      cover: 'linear-gradient(135deg, #000, #fff)',
    });
  });

  test('GET /api/products retorna lista de produtos ativos', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(1);
    expect(res.body[0].name).toBe('Produto Teste');
  });

  test('POST /api/orders com dados válidos cria pedido pending', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), ...CUSTOMER });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('pending');
    expect(res.body.pixCode).toMatch(/^000201/);
    expect(res.body.amountCents).toBe(2990);
  });

  test('POST /api/orders ignora preço enviado pelo cliente (R1)', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({
        productId: product._id.toString(),
        ...CUSTOMER,
        priceCents: 1,
        amountCents: 1,
      });

    expect(res.status).toBe(201);
    expect(res.body.amountCents).toBe(2990);
  });

  test('POST /api/orders com e-mail inválido retorna 400', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), name: 'Michael', email: 'email-invalido' });

    expect(res.status).toBe(400);
    expect(res.body.fields.email).toBeDefined();
  });

  test('POST /api/orders com productId malformado retorna 400', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ productId: 'abc', ...CUSTOMER });

    expect(res.status).toBe(400);
    expect(res.body.fields.productId).toBeDefined();
  });

  test('POST /api/orders com nome não textual retorna 400', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), name: 123, email: CUSTOMER.email });

    expect(res.status).toBe(400);
    expect(res.body.fields.name).toBeDefined();
  });

  test('POST /api/orders com produto inexistente retorna 404', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ productId: new mongoose.Types.ObjectId().toString(), ...CUSTOMER });

    expect(res.status).toBe(404);
  });

  test('GET /api/orders/:id retorna pedido existente', async () => {
    const created = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), ...CUSTOMER });

    const res = await request(app).get(
      `/api/orders/${created.body._id}?email=${CUSTOMER.email}`,
    );

    expect(res.status).toBe(200);
    expect(res.body._id).toBe(created.body._id);
  });

  test('GET /api/orders/:id com id malformado retorna 400', async () => {
    const res = await request(app).get(`/api/orders/abc?email=${CUSTOMER.email}`);
    expect(res.status).toBe(400);
  });

  test('GET /api/orders/:id sem e-mail retorna 400', async () => {
    const created = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), ...CUSTOMER });

    const res = await request(app).get(`/api/orders/${created.body._id}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toBeDefined();
  });

  test('GET /api/orders/:id com e-mail divergente retorna 404', async () => {
    const created = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), ...CUSTOMER });

    const res = await request(app).get(`/api/orders/${created.body._id}?email=outra@example.com`);

    expect(res.status).toBe(404);
  });

  test('POST /api/orders/:id/sandbox-status altera status', async () => {
    const created = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), ...CUSTOMER });

    const res = await request(app)
      .post(`/api/orders/${created.body._id}/sandbox-status`)
      .send({ status: 'paid' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('paid');

    const persisted = await Order.findById(created.body._id);
    expect(persisted.status).toBe('paid');
  });

  test('sandbox-status com status inválido retorna 400', async () => {
    const created = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), ...CUSTOMER });

    const res = await request(app)
      .post(`/api/orders/${created.body._id}/sandbox-status`)
      .send({ status: 'banana' });

    expect(res.status).toBe(400);
  });

  test('sandbox-status não permite paid regredir (R4)', async () => {
    const created = await request(app)
      .post('/api/orders')
      .send({ productId: product._id.toString(), ...CUSTOMER });

    await request(app)
      .post(`/api/orders/${created.body._id}/sandbox-status`)
      .send({ status: 'paid' });

    const res = await request(app)
      .post(`/api/orders/${created.body._id}/sandbox-status`)
      .send({ status: 'failed' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Pedido já foi pago');
  });

  test('rota inexistente responde 404 em JSON', async () => {
    const res = await request(app).get('/api/nao-existe');

    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body.message).toBe('Rota não encontrada');
  });
});
