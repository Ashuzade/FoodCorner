import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import foodRouter from "./routes/foodRoute.js";
import userRouter from './routes/userRoute.js';
import foodModel from './models/foodModel.js'; // Added import for foodModel
import 'dotenv/config';
import cartRouter from "./routes/cartRoute.js";
import orderRouter from "./routes/orderRoute.js";


// app config
const app = express();
const port = process.env.PORT || 4000; // Using environment variable for port, with fallback

// middleware
app.use(express.json());
app.use(cors());

// db connection
connectDB();

// Static files
app.use("/images", express.static('uploads')); // Serve static images from 'uploads' folder

// API Endpoints Routes
app.use("/api/food", foodRouter);
app.use("/api/user", userRouter);
app.use("/api/cart", cartRouter);
app.use("/api/order", orderRouter);

// New API endpoint to delete food item from DB by ID
app.delete("/api/food/remove/:id", async (req, res) => {
    const id = req.params.id;
    try {
        const deletedItem = await foodModel.findByIdAndDelete(id);
        if (!deletedItem) {
            return res.status(404).json({ success: false, message: "Food item not found" });
        }
        res.json({ success: true, message: "Food item removed successfully" });
    } catch (error) {
        console.error("Delete error:", error);
        res.status(500).json({ success: false, message: "Failed to delete food item" });
    }
});


// Start server
app.get("/", (req, res) => {
    res.send("API Working");
});

app.listen(port, () => {
    console.log(`Server started on http://localhost:${port}`);
});
