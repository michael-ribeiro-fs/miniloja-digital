const Product = require("../models/Product");

async function listProducts(req, res, next) {
  try {
    const products = await Product.find({ active: true }).lean();
    res.json(products);
  } catch (err) {
    next(err);
  }
}

module.exports = { listProducts };
