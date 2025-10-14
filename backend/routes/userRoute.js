// backend/routes/userRoute.js
import express from 'express';
import { auth } from '../middlewares/auth.js'; // Assuming your auth middleware is here
import {
    loginUser,        // Existing authentication function
    registerUser,     // Existing authentication function
    getUserSettings,  // New settings function
    addAddress,       // New settings function
    updateAddress,    // New settings function
    deleteAddress,    // New settings function
    updateBankDetails,// New settings function
    changePassword,   // New settings function
    // addFavoriteItem, // Uncomment if implementing favorite item APIs
    // removeFavoriteItem, // Uncomment if implementing favorite item APIs
} from '../controllers/userController.js'; // Import ALL relevant functions from userController.js

const userRouter = express.Router();

// --- Authentication Routes ---
userRouter.post("/register", registerUser);
userRouter.post("/login", loginUser);

// --- User Settings Routes (all require authentication via 'auth' middleware) ---
userRouter.post('/get-settings', auth, getUserSettings);
userRouter.post('/add-address', auth, addAddress);
userRouter.post('/update-address', auth, updateAddress); // For updating existing address by index
userRouter.post('/delete-address', auth, deleteAddress);
userRouter.post('/update-bank', auth, updateBankDetails);
userRouter.post('/change-password', auth, changePassword);
// userRouter.post('/add-favorite', auth, addFavoriteItem); // Uncomment if implementing favorite item APIs
// userRouter.post('/remove-favorite', auth, removeFavoriteItem); // Uncomment if implementing favorite item APIs

export default userRouter;
