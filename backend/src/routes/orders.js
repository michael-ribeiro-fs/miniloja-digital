const { Router } = require('express');
const {
  createOrder,
  getOrder,
  sandboxStatus,
} = require('../controllers/ordersController');
const validateOrder = require('../middlewares/validateOrder');

const router = Router();

router.post('/', validateOrder, createOrder);
router.get('/:id', getOrder);
router.post('/:id/sandbox-status', sandboxStatus);

module.exports = router;
