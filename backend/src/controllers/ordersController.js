const Order = require('../models/Order');
const Product = require('../models/Product');
const { createPix, setStatus } = require('../services/paymentGateway');

async function createOrder(req, res, next) {
  try {
    const { productId, name, email } = req.body;

    const product = await Product.findById(productId);
    if (!product || !product.active) {
      return res.status(404).json({ message: 'Produto não encontrado' });
    }

    // Cria pedido com dados do produto (nunca confia no preço do front)
    const order = new Order({
      productId: product._id,
      productName: product.name,
      amountCents: product.priceCents,
      customerName: name.trim(),
      customerEmail: email.trim().toLowerCase(),
      status: 'pending',
      pixCode: 'PENDENTE', // será atualizado abaixo
    });

    // Gera Pix via gateway simulado
    const { tradeNo, pixCode } = createPix(order);
    order.pixCode = pixCode;
    order.gatewayTradeNo = tradeNo;
    await order.save();

    return res.status(201).json(order);
  } catch (err) {
    return next(err);
  }
}

async function getOrder(req, res, next) {
  try {
    const { id } = req.params;
    const { email } = req.query;

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: 'Pedido não encontrado' });
    }

    // Se email foi passado (consulta), valida
    if (email && order.customerEmail !== email.trim().toLowerCase()) {
      return res.status(404).json({ message: 'Pedido não encontrado' });
    }

    return res.json(order);
  } catch (err) {
    return next(err);
  }
}

// Rota de sandbox: simula mudança de status do gateway
async function sandboxStatus(req, res, next) {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ message: 'Rota disponível apenas em dev' });
    }

    const { id } = req.params;
    const { status } = req.body;

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: 'Pedido não encontrado' });
    }

    // Regra: pedido pago não volta atrás
    if (order.status === 'paid') {
      return res.status(400).json({ message: 'Pedido já foi pago' });
    }

    const updated = setStatus(order, status);
    order.status = updated.status;
    await order.save();

    return res.json(order);
  } catch (err) {
    return next(err);
  }
}

module.exports = { createOrder, getOrder, sandboxStatus };
