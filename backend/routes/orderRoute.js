// backend/routes/orderRoute.js
import express from "express";
import { placeOrder, confirmPayment, listOrders, listAllOrdersAdmin, updateOrderStatus } from "../controllers/orderController.js"; // Import new admin functions
import { auth } from "../middlewares/auth.js";
import multer from 'multer';

const orderRouter = express.Router();

const storage = multer.diskStorage({
    destination: "uploads",
    filename: (req, file, cb) => {
        return cb(null, `${Date.now()}${file.originalname}`);
    }
});
const upload = multer({ storage: storage });

// User-facing routes
orderRouter.post("/place", auth, upload.single("screenshot"), placeOrder);
orderRouter.post("/myorders", auth, listOrders);
orderRouter.post("/confirm-payment", auth, confirmPayment); // This route might be used for admin later

// NEW: Admin-facing routes (no 'auth' middleware here, assuming admin has separate auth or is handled differently)
orderRouter.get("/admin/list", listAllOrdersAdmin); // GET request to list all orders for admin
orderRouter.post("/admin/status", updateOrderStatus); // POST request to update order status

export default orderRouter;