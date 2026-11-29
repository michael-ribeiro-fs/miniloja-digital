const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    productName: { type: String, required: true },
    amountCents: { type: Number, required: true },
    customerName: { type: String, required: true },
    customerEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'expired'],
      default: 'pending',
    },
    pixCode: { type: String, required: true },
    gatewayTradeNo: { type: String },
    // Status bruto devolvido pelo gateway (approved, declined...), para auditoria.
    gatewayStatus: { type: String },
  },
  { timestamps: true, versionKey: false },
);

orderSchema.index({ customerEmail: 1 });

module.exports = mongoose.model('Order', orderSchema);
