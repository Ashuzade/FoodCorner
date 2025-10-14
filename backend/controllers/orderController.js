// backend/controllers/orderController.js
import orderModel from '../models/orderModel.js';
import userModel from '../models/userModel.js';
import fs from 'fs';
import { createWorker } from 'tesseract.js';

// Initialize Tesseract worker globally to reuse it
let worker = null;
const initializeTesseract = async () => {
    if (!worker) {
        console.log("[OCR] Initializing Tesseract.js worker...");
        worker = await createWorker('eng');
        console.log("[OCR] Tesseract.js worker initialized.");
    }
    return worker;
};

initializeTesseract().catch(e => console.error("[OCR] Failed to initialize Tesseract worker:", e));


export const placeOrder = async (req, res) => {
    console.log("[Order Controller] Inside placeOrder, req.userId:", req.userId);
    console.log("[Order Controller] Request Body (after multer):", req.body);
    console.log("[Order Controller] Uploaded File:", req.file);

    const screenshotPath = req.file ? `uploads/${req.file.filename}` : null;

    try {
        let { address, items, amount, paidAmount } = req.body;

        const cleanupFile = () => {
            if (screenshotPath && fs.existsSync(screenshotPath)) {
                fs.unlink(screenshotPath, (err) => {
                    if (err) console.error("Failed to delete file:", err);
                });
            }
        };

        try {
            address = JSON.parse(address);
            items = JSON.parse(items);
        } catch (parseError) {
            cleanupFile();
            console.error("[Order Controller] JSON parsing error for address or items:", parseError);
            return res.status(400).json({ success: false, message: "Invalid data format for address or cart items." });
        }

        amount = parseFloat(amount);
        paidAmount = parseFloat(paidAmount);

        const userId = req.userId;
        const paymentScreenshot = req.file ? req.file.filename : undefined;

        if (!userId) { cleanupFile(); return res.status(401).json({ success: false, message: "Unauthorized: User ID not found. Login required." }); }
        if (!items || !Array.isArray(items) || items.length === 0) { cleanupFile(); return res.status(400).json({ success: false, message: "Cart is empty or invalid format for items." }); }
        if (!address || typeof address !== 'object' || Object.keys(address).length === 0) { cleanupFile(); return res.status(400).json({ success: false, message: "Invalid or empty address format." }); }
        if (isNaN(amount) || amount <= 0) { cleanupFile(); return res.status(400).json({ success: false, message: "Invalid total order amount. Must be a positive number." }); }
        if (isNaN(paidAmount) || paidAmount < 0) { cleanupFile(); return res.status(400).json({ success: false, message: "Invalid amount paid. Must be a non-negative number." }); }
        if (!paymentScreenshot) { cleanupFile(); return res.status(400).json({ success: false, message: "Payment screenshot is required." }); }


        let ocrExtractedAmount = null;
        let ocrFoundExactMatch = false;
        const tolerance = 0.01;

        if (screenshotPath) {
            try {
                const activeWorker = await initializeTesseract();
                const { data: { text } } = await activeWorker.recognize(screenshotPath);
                console.log("[OCR] Extracted text from screenshot:", text);

                const amountRegex = /(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/g;
                let matches = text.match(amountRegex);

                if (matches && matches.length > 0) {
                    let potentialAmounts = matches.map(m => parseFloat(m.replace(/,/g, '')));
                    potentialAmounts = potentialAmounts.filter(a => !isNaN(a) && a >= 0);

                    console.log(`[OCR] All potential numbers extracted: [${potentialAmounts.join(', ')}]`);

                    for (const ocrValue of potentialAmounts) {
                        if (Math.abs(ocrValue - amount) < tolerance) {
                            ocrExtractedAmount = ocrValue;
                            ocrFoundExactMatch = true;
                            console.log(`[OCR] Found EXACT MATCH: ${ocrExtractedAmount} for total amount ${amount}`);
                            break;
                        }
                    }
                }

                if (!ocrFoundExactMatch) {
                    console.warn(`[OCR] Could not find an exact match for total amount (${amount}) in the screenshot text.`);
                }

            } catch (ocrError) {
                console.error("[OCR] Error during OCR processing:", ocrError);
                ocrFoundExactMatch = false;
            }
        }

        let finalPaymentStatus;
        let frontendMessage;

        if (ocrFoundExactMatch) {
            finalPaymentStatus = "Completed (OCR Verified)";
            frontendMessage = "✅ Payment Verified! Order placed successfully.";
            console.log(`[Order Controller] Payment status set to 'Completed' based on OCR exact match.`);

            const newOrder = await orderModel.create({
                userId,
                cartItems: items,
                shippingAddress: address,
                totalAmount: amount,
                paymentStatus: finalPaymentStatus,
                paidAmount: paidAmount,
                paymentScreenshot: paymentScreenshot,
                ocrExtractedAmount: ocrExtractedAmount,
                orderDate: new Date(),
                status: 'Pending' // Default status for new orders
            });

            await userModel.findByIdAndUpdate(userId, { cartData: {} });
            console.log(`[Order Controller] User ${userId}'s cart cleared after successful order.`);

            console.log(`[Order Controller] New order placed with ID: ${newOrder._id} and final status: ${newOrder.paymentStatus}`);

            res.status(201).json({
                success: true,
                message: frontendMessage,
                orderId: newOrder._id,
                paymentStatus: newOrder.paymentStatus,
                screenshotPath: newOrder.paymentScreenshot
            });

        } else {
            cleanupFile();
            console.error(`[Order Controller] Payment failed: OCR could not find exact match for total amount (${amount}). User input amount was (${paidAmount}). No order will be created.`);

            let failMessage = "❌ Transaction Failed: OCR could not match the payment amount from the screenshot. Please ensure the exact order total is visible and clear in your screenshot.";

            if (Math.abs(paidAmount - amount) > tolerance) {
                 failMessage = "❌ Transaction Failed: The amount you entered does not match the order total, and OCR could not verify the payment from your screenshot. Please re-check the amount and upload the actual payment screenshot for verification.";
            }

            return res.status(400).json({
                success: false,
                message: failMessage
            });
        }

    } catch (error) {
        cleanupFile();
        console.error("[Order Controller] Order placing error:", error);
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            return res.status(400).json({ success: false, message: `Validation Error: ${messages.join(', ')}` });
        }
        res.status(500).json({
            success: false,
            message: "Server error. Could not place order.",
        });
    }
};

export const listOrders = async (req, res) => {
    console.log("[Order Controller] Inside listOrders, req.userId:", req.userId);
    try {
        if (!req.userId) {
            return res.status(401).json({ success: false, message: "Unauthorized: User ID not found. Login required." });
        }
        const orders = await orderModel.find({ userId: req.userId }).sort({ orderDate: -1 });

        if (orders.length === 0) {
            return res.json({ success: true, message: "No orders found for this user.", data: [] });
        }

        console.log(`[Order Controller] Found ${orders.length} orders for user ${req.userId}.`);
        res.json({ success: true, data: orders });

    } catch (error) {
        console.error("[Order Controller] Error listing orders:", error);
        res.status(500).json({ success: false, message: "Server error. Could not retrieve orders." });
    }
};

// --- NEW: Admin function to list ALL orders ---
export const listAllOrdersAdmin = async (req, res) => {
    // In a real app, you'd add an admin role check here (e.g., req.user.isAdmin)
    console.log("[Order Controller] Inside listAllOrdersAdmin.");
    try {
        const orders = await orderModel.find({}).sort({ orderDate: -1 }); // Fetch all orders, newest first
        res.json({ success: true, data: orders });
    } catch (error) {
        console.error("Error listing all orders for admin:", error);
        res.status(500).json({ success: false, message: "Server error. Could not retrieve all orders." });
    }
};

// --- NEW: Admin function to update order status ---
export const updateOrderStatus = async (req, res) => {
    // In a real app, you'd add an admin role check here
    console.log("[Order Controller] Inside updateOrderStatus.");
    try {
        const { orderId, status } = req.body;

        if (!orderId || !status) {
            return res.status(400).json({ success: false, message: "Missing order ID or status." });
        }

        // Validate status against allowed enum values
        const allowedStatuses = ['Pending', 'Food Processing', 'Out for Delivery', 'Delivered', 'Cancelled'];
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid status provided." });
        }

        const order = await orderModel.findByIdAndUpdate(orderId, { status: status }, { new: true }); // {new: true} returns the updated document

        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found." });
        }

        console.log(`[Order Controller] Order ${orderId} status updated to: ${status}`);
        res.json({ success: true, message: `Order status updated to ${status}.`, data: order });

    } catch (error) {
        console.error("Error updating order status:", error);
        res.status(500).json({ success: false, message: "Server error updating order status." });
    }
};


export const confirmPayment = async (req, res) => {
    console.log("[Order Controller] Inside confirmPayment, req.userId:", req.userId);
    console.log("[Order Controller] Confirm Payment Request Body:", req.body);
    try {
        const { orderId, paymentId, status } = req.body;

        if (!orderId || !status) {
            return res.status(400).json({ success: false, message: "Missing payment confirmation details (orderId or status)." });
        }
        const allowedStatuses = ['Completed', 'Failed', 'Pending', 'Refunded', 'Mismatched Amount', 'Awaiting Screenshot Review', 'Completed (OCR Verified)', 'Awaiting Screenshot Review (User Matched, OCR Failed/No Match)'];
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid payment status provided." });
        }

        const order = await orderModel.findById(orderId);

        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found." });
        }

        if (req.userId && order.userId.toString() !== req.userId) {
            console.warn(`[Order Controller] Unauthorized attempt to update order ${orderId} by user ${req.userId}.`);
            return res.status(403).json({ success: false, message: "Unauthorized to update this order." });
        }

        order.paymentStatus = status;
        order.paymentId = paymentId || order.paymentId;
        await order.save();

        console.log(`[Order Controller] Order ${orderId} payment status updated to: ${status}`);
        res.json({ success: true, message: `Payment status for order ${orderId} updated to ${status}.` });

    } catch (error) {
        console.error("[Order Controller] Error confirming payment:", error);
        res.status(500).json({ success: false, message: "Server error during payment confirmation." });
    }
};