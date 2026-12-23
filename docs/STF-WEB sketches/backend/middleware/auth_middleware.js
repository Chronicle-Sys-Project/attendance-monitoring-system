import jwt from "jsonwebtoken";
import pool from "../configs/db.js"; ;

// For protecting routes that require authentication
export const protect = async (req, res, next) => {
    let token = req.cookies.token;

    if (!token) {
        return res.status(401).json({message: 'Not authorized, no token'});
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
            
        // Fetch user but EXCLUDE password_hash for security
        const user = await pool.query(
            'SELECT id, email, full_name, role, phone_number, tg_username FROM users WHERE id = $1', 
            [decoded.id] 
        );

        if (user.rows.length === 0) {
            return res.status(401).json({message: 'Not authorized, user not found'});
        }

        req.user = user.rows[0];
        next();
    } catch (error) {
        console.error(error);
        return res.status(401).json({message: 'Not authorized, invalid token'});
    }
};

// For protecting routes that require admin access
export const adminOnly = (req, res, next) => {
    if (req.user && req.user.role === 'admin' ) {
        next();
    } 
    else {
        return res.status(401).json({message: 'Not authorized, admin only'});
    }
};