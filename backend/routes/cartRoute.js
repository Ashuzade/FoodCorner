import express from "express";
import { addToCart, removeFromCart, getCart } from "../controllers/cartController.js";
import { auth } from "../middlewares/auth.js"; // Correct import of named export
import { get } from "mongoose"; // This import seems unused, you might want to remove it if not needed

const cartRouter = express.Router();

//api endpoints
cartRouter.post("/add", auth, addToCart); // CHANGE HERE
cartRouter.post("/remove", auth, removeFromCart); // CHANGE HERE
cartRouter.post("/get", auth, getCart); // CHANGE HERE

export default cartRouter;