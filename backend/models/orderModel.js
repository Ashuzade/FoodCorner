// backend/models/orderModel.js
import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true },
    cartItems: { type: Array, required: true },
    shippingAddress: { type: Object, required: true },
    totalAmount: { type: Number, required: true },
    paymentStatus: { type: String, default: "Pending" }, // e.g., "Completed (OCR Verified)", "Awaiting Screenshot Review", "Failed"
    paidAmount: { type: Number }, // Amount user claimed to pay
    paymentScreenshot: { type: String }, // Filename of the screenshot
    ocrExtractedAmount: { type: Number }, // Amount extracted by OCR
    orderDate: { type: Date, default: Date.now },
    // NEW FIELD: Order status for admin to manage
    status: {
        type: String,
        enum: ['Pending', 'Food Processing', 'Out for Delivery', 'Delivered', 'Cancelled'],
        default: 'Pending'
    }
}, { minimize: false });

const orderModel = mongoose.models.order || mongoose.model('order', orderSchema);

export default orderModel;