const { Router } = require('express');
const { listProducts } = require('../controllers/productsController');

const router = Router();

router.get('/', listProducts);

module.exports = router;
