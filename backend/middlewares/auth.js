// backend/middlewares/auth.js
import jwt from 'jsonwebtoken';

export const auth = (req, res, next) => {
    const authHeader = req.headers.authorization;
    let token;

    if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.split(' ')[1];
    } else if (req.headers.token) {
        token = req.headers.token;
    }

    if (!token) {
        console.log("[Auth Middleware] No token provided in headers.");
        return res.status(401).json({ success: false, message: 'No token provided. Login required.' });
    }

    try {
        if (!process.env.JWT_SECRET) {
            console.error("[Auth Middleware] JWT_SECRET is not defined in environment variables!");
            return res.status(500).json({ success: false, message: "Server configuration error." });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log("[Auth Middleware] Decoded JWT payload:", decoded);

        if (!decoded.id) {
            console.error("[Auth Middleware] Decoded token payload is missing 'id' property. Check your JWT creation logic.");
            return res.status(403).json({ success: false, message: "Invalid token payload: missing user ID" });
        }

        req.userId = decoded.id;
        console.log(`[Auth Middleware] req.userId set to: ${req.userId}`);
        next();
    } catch (err) {
        console.error(`[Auth Middleware] JWT verification error: ${err.message}`);
        if (err.name === 'TokenExpiredError') {
            return res.status(401).json({ success: false, message: 'Token expired. Please log in again.' });
        } else if (err.name === 'JsonWebTokenError') {
            return res.status(403).json({ success: false, message: 'Invalid token. Please log in again.' });
        }
        return res.status(500).json({ success: false, message: 'Server error during authentication.' });
    }
};