const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    type: { type: String, required: true },
    description: { type: String, required: true },
    priceCents: { type: Number, required: true, min: 0 },
    active: { type: Boolean, default: true },
    cover: { type: String, required: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Product', productSchema);
