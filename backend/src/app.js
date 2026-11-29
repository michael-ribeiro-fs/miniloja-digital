const express = require('express');
const cors = require('cors');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const errorHandler = require('./middlewares/errorHandler');
const { getGatewayMode } = require('./services/paymentGateway');

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  }),
);
app.use(express.json({ limit: '10kb' }));

// `gateway` deixa explícito para o operador se a demo está em modo real ou mock.
app.get('/api/health', (req, res) => res.json({ ok: true, gateway: getGatewayMode() }));
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

// API 100% JSON: rota desconhecida não pode cair no HTML padrão do Express.
app.use((req, res) => res.status(404).json({ message: 'Rota não encontrada' }));

app.use(errorHandler);

module.exports = app;
