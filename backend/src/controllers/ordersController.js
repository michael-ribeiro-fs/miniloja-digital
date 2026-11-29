const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { createPix, requestStatusChange } = require('../services/paymentGateway');
const { isAllowedStatus, canTransition } = require('../utils/orderStatus');

const EMAIL_REQUIRED_MESSAGE = 'Informe o e-mail usado na compra';
const INVALID_ID_MESSAGE = 'id inválido';

function isSandboxEnabled() {
  if (process.env.ALLOW_SANDBOX === 'true') return true;
  if (process.env.ALLOW_SANDBOX === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}

async function createOrder(req, res, next) {
  try {
    const { productId, name, email } = req.body;

    const product = await Product.findById(productId);
    if (!product || !product.active) {
      return res.status(404).json({ message: 'Produto não encontrado' });
    }

    // R1: nome e preço vêm do banco; o cliente só escolhe o productId.
    const order = new Order({
      productId: product._id,
      productName: product.name,
      amountCents: product.priceCents,
      customerName: name,
      customerEmail: email,
      status: 'pending',
    });

    // Pedido sem pagamento não existe: se o gateway falhar, nada é persistido.
    const payment = await createPix(order);

    order.pixCode = payment.pixCode;
    order.gatewayTradeNo = payment.tradeNo;
    order.gatewayStatus = payment.gatewayStatus;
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

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: INVALID_ID_MESSAGE });
    }

    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ message: EMAIL_REQUIRED_MESSAGE });
    }

    const order = await Order.findById(id);

    // 404 também quando o e-mail não confere: não revela que o id existe.
    if (!order || order.customerEmail !== email.trim().toLowerCase()) {
      return res.status(404).json({ message: 'Pedido não encontrado' });
    }

    return res.json(order);
  } catch (err) {
    return next(err);
  }
}

async function sandboxStatus(req, res, next) {
  try {
    if (!isSandboxEnabled()) {
      return res.status(403).json({ message: 'Rota disponível apenas em sandbox' });
    }

    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: INVALID_ID_MESSAGE });
    }

    if (!isAllowedStatus(status)) {
      return res.status(400).json({ message: 'Status inválido' });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: 'Pedido não encontrado' });
    }

    if (order.status === 'paid') {
      return res.status(400).json({ message: 'Pedido já foi pago' });
    }

    if (!canTransition(order.status, status)) {
      return res.status(400).json({ message: 'Transição de status não permitida' });
    }

    // R5: o status gravado vem da resposta do gateway, nunca do corpo enviado.
    const result = await requestStatusChange(order, status);

    order.status = result.status;
    order.gatewayStatus = result.gatewayStatus;
    await order.save();

    return res.json(order);
  } catch (err) {
    return next(err);
  }
}

module.exports = { createOrder, getOrder, sandboxStatus };
