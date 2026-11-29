const request = require("supertest");
const app = require("../src/app");
const Product = require("../src/models/Product");
const Order = require("../src/models/Order");

describe("API crítica", () => {
  let product;

  beforeEach(async () => {
    product = await Product.create({
      name: "Produto Teste",
      type: "E-book",
      description: "Descrição teste",
      priceCents: 2990,
      active: true,
      cover: "linear-gradient(135deg, #000, #fff)",
    });
  });

  test("GET /api/products retorna lista de produtos ativos", async () => {
    const res = await request(app).get("/api/products");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(1);
    expect(res.body[0].name).toBe("Produto Teste");
  });

  test("POST /api/orders com dados válidos cria pedido pending", async () => {
    const res = await request(app).post("/api/orders").send({
      productId: product._id.toString(),
      name: "Michael Ribeiro",
      email: "michael@example.com",
    });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("pending");
    expect(res.body.pixCode).toMatch(/^000201/);
    expect(res.body.amountCents).toBe(2990);
  });

  test("POST /api/orders com e-mail inválido retorna 400", async () => {
    const res = await request(app).post("/api/orders").send({
      productId: product._id.toString(),
      name: "Michael",
      email: "email-invalido",
    });

    expect(res.status).toBe(400);
    expect(res.body.fields.email).toBeDefined();
  });

  test("GET /api/orders/:id retorna pedido existente", async () => {
    const created = await request(app).post("/api/orders").send({
      productId: product._id.toString(),
      name: "Michael",
      email: "michael@example.com",
    });

    const res = await request(app).get(`/api/orders/${created.body._id}`);
    expect(res.status).toBe(200);
    expect(res.body._id).toBe(created.body._id);
  });

  test("POST /api/orders/:id/sandbox-status altera status (gateway simulado)", async () => {
    const created = await request(app).post("/api/orders").send({
      productId: product._id.toString(),
      name: "Michael",
      email: "michael@example.com",
    });

    const res = await request(app)
      .post(`/api/orders/${created.body._id}/sandbox-status`)
      .send({ status: "paid" });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("paid");

    // Confirma persistência
    const persisted = await Order.findById(created.body._id);
    expect(persisted.status).toBe("paid");
  });
});
