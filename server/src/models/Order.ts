import mongoose, { Schema } from 'mongoose';

const orderSchema = new Schema({
  orderId: { type: String, required: true, unique: true, index: true },
  customer: { name: String, phone: String, email: String, address: String, city: String, state: String, pinCode: String },
  items: [{ productId: { type: Schema.Types.ObjectId, ref: 'Product' }, title: String, image: String, quantity: Number, unitPrice: Number, lineTotal: Number }],
  subtotal: { type: Number, required: true }, total: { type: Number, required: true },
  status: { type: String, default: 'Confirmed' },
}, { timestamps: true });

export const Order = mongoose.model('Order', orderSchema);
