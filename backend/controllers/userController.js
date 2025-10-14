import userModel from "../models/userModel.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import validator from "validator";

// create token
const createToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '3d' });
};

// login user
export const loginUser = async (req, res) => { // CHANGED: Added 'export' here
    const { email, password } = req.body;

    try {
        const user = await userModel.findOne({ email });

        if (!user) {
            return res.json({ success: false, message: "User doesn't exist" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.json({ success: false, message: "Invalid credentials" });
        }

        const token = createToken(user._id);

        res.json({
            success: true,
            token,
            user: {
                _id: user._id,
                email: user.email,
                name: user.name
            }
        });
    } catch (error) {
        console.error("Error logging in user:", error);
        res.json({ success: false, message: "Error during login" });
    }
};

// register user
export const registerUser = async (req, res) => { // CHANGED: Added 'export' here
    const { name, password, email } = req.body;

    try {
        const exists = await userModel.findOne({ email });
        if (exists) {
            return res.json({ success: false, message: "User already exists" });
        }

        if (!validator.isEmail(email)) {
            return res.json({ success: false, message: "Please enter a valid email" });
        }

        if (password.length < 8) {
            return res.json({ success: false, message: "Password must be at least 8 characters long" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new userModel({
            name,
            email,
            password: hashedPassword
        });

        const user = await newUser.save();
        const token = createToken(user._id);

        res.json({
            success: true,
            token,
            user: {
                _id: user._id,
                email: user.email,
                name: user.name
            }
        });
    } catch (error) {
        console.error("Error registering user:", error);
        res.json({ success: false, message: "Something went wrong during registration" });
    }
};

// --- Settings Functions (already correctly exported with 'export const') ---

export const getUserSettings = async (req, res) => {
    try {
        const userId = req.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized: User ID not found." });
        }
        const user = await userModel.findById(userId)
            .select('name email addresses bankDetails favoriteItems');
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }
        res.json({ success: true, data: user });
    } catch (error) {
        console.error("Error fetching user settings:", error);
        res.status(500).json({ success: false, message: "Server error fetching user settings." });
    }
};

export const addAddress = async (req, res) => {
    try {
        const userId = req.userId;
        const { address } = req.body;
        if (!userId || !address) {
            return res.status(400).json({ success: false, message: "Missing user ID or address data." });
        }
        const user = await userModel.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }
        user.addresses.push(address);
        await user.save();
        res.json({ success: true, message: "Address added successfully.", data: user.addresses });
    } catch (error) {
        console.error("Error adding address:", error);
        res.status(500).json({ success: false, message: "Server error adding address." });
    }
};

export const updateAddress = async (req, res) => {
    try {
        const userId = req.userId;
        const { index, address } = req.body;
        if (!userId || index === undefined || !address) {
            return res.status(400).json({ success: false, message: "Missing data for address update." });
        }
        const user = await userModel.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }
        if (index < 0 || index >= user.addresses.length) {
            return res.status(400).json({ success: false, message: "Invalid address index." });
        }
        user.addresses[index] = address;
        await user.save();
        res.json({ success: true, message: "Address updated successfully.", data: user.addresses });
    } catch (error) {
        console.error("Error updating address:", error);
        res.status(500).json({ success: false, message: "Server error updating address." });
    }
};

export const deleteAddress = async (req, res) => {
    try {
        const userId = req.userId;
        const { index } = req.body;
        if (!userId || index === undefined) {
            return res.status(400).json({ success: false, message: "Missing data for address deletion." });
        }
        const user = await userModel.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }
        if (index < 0 || index >= user.addresses.length) {
            return res.status(400).json({ success: false, message: "Invalid address index." });
        }
        user.addresses.splice(index, 1);
        await user.save();
        res.json({ success: true, message: "Address deleted successfully.", data: user.addresses });
    } catch (error) {
        console.error("Error deleting address:", error);
        res.status(500).json({ success: false, message: "Server error deleting address." });
    }
};

export const updateBankDetails = async (req, res) => {
    try {
        const userId = req.userId;
        const { bankDetails } = req.body;
        if (!userId || !bankDetails) {
            return res.status(400).json({ success: false, message: "Missing user ID or bank details." });
        }
        const user = await userModel.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }
        user.bankDetails = bankDetails;
        await user.save();
        res.json({ success: true, message: "Bank details updated successfully.", data: user.bankDetails });
    } catch (error) {
        console.error("Error updating bank details:", error);
        res.status(500).json({ success: false, message: "Server error updating bank details." });
    }
};

export const changePassword = async (req, res) => {
    try {
        const userId = req.userId;
        const { currentPassword, newPassword } = req.body;
        if (!userId || !currentPassword || !newPassword) {
            return res.status(400).json({ success: false, message: "Missing current or new password." });
        }
        const user = await userModel.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: "Incorrect current password." });
        }
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);
        await user.save();
        res.json({ success: true, message: "Password changed successfully." });
    } catch (error) {
        console.error("Error changing password:", error);
        res.status(500).json({ success: false, message: "Server error changing password." });
    }
};
