import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../configs/db.js';

const cookieOptions = {
    httpOnly: true, // 'secure' for HTTPS
    secure: process.env.NODE_ENV === 'production', // for HTTPS
    sameSite: 'Strict', // 'Strict' for HTTPS
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
};

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' }); // 30 days of expiration for JWT because of security for token
}



// POST /register: 
// Accepts the user data + an array of team_ids
export const register = async (req, res) => {
    const { email, full_name, password, phone_number, role, team_ids, tg_username } = req.body;

    // validate if using institutional email
    if (!email.endsWith('@neu.edu.ph')) {
        return res.status(400).json({ message: 'Only @neu.edu.ph emails are allowed' });
    }

    // For security of password
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // check if user already exists
        const userExists = await client.query(
            'SELECT * FROM users WHERE email = $1',
            [email]
        );

        if (userExists.rows.length > 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'User already exists' });
        }

        // why salt? for randomness
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = await client.query(
            `INSERT INTO users (email, password_hash, full_name, role, phone_number, tg_username) 
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, email, full_name, role`,
            [email, hashedPassword, full_name, role || 'student', phone_number, tg_username]
        );

        const userId = newUser.rows[0].id;

        // Insert user_teams
        if (team_ids && team_ids.length > 0) {
            for (const teamId of team_ids) {
                await client.query(
                    'INSERT INTO user_teams (user_id, team_id) VALUES ($1, $2)',
                    [userId, teamId]
                );
            }
        }

        await client.query('COMMIT');

        // TODO: Send verification email
        const token = generateToken(userId);
        res.cookie('token', token, cookieOptions);
        res.status(201).json({ success: true, data: newUser.rows[0] });
    }
    catch (error) {
        // rollback transaction
        await client.query('ROLLBACK');
        console.error('Error registering user:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
    // release connection for security from pool
    finally {
        client.release();
    }
}

// POST /login: 
// Validates password and returns user info + role.
export const login = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    try {
        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1',
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const user = result.rows[0];
        const isMatch = await bcrypt.compare(password, user.password_hash);

        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const token = generateToken(user.id);
        res.cookie('token', token, cookieOptions);
        
        delete user.password_hash;
        res.json({ success: true, data: user })
    }
    catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
    
}

export const logout = async (req, res) => {
    res.cookie('token', '', {
        ...cookieOptions,
        maxAge: 1, // expire the cookie immediately
    });
    res.json({ success: true, message: 'Logged out successfully' });
}



