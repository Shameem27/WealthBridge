const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const db = require('../config/db');

dotenv.config();

const protect = async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // SPECIAL CASE: Hardcoded Admin
            if (decoded.id == 999999) {
                req.user = { id: 999999, role: 'admin' };
                return next();
            }

            // Check if user exists and token version matches
            // We need to fetch user from DB to verify version
            const [users] = await db.query(
                'SELECT user_id, role, token_version FROM users WHERE user_id = ?',
                [decoded.id]
            );

            if (users.length === 0) {
                return res.status(401).json({ message: 'Not authorized, user not found' });
            }

            const user = users[0];

            // If token has version check (older tokens might not have version if we just migrated)
            // We should enforce version check if present in token.
            // If decoded.version is undefined (old tokens), and user.token_version is 0, it's fine.
            // But if user.token_version > 0 and decoded.version is undefined, invalid.
            // If decoded.version is defined, it MUST match user.token_version.

            const tokenVersion = decoded.version || 0;
            if (tokenVersion !== user.token_version) {
                return res.status(401).json({ message: 'Not authorized, session expired' });
            }

            req.user = { id: user.user_id, role: user.role };
            next();
        } catch (error) {
            console.error(error);
            res.status(401).json({ message: 'Not authorized, token failed' });
        }
    }

    if (!token) {
        res.status(401).json({ message: 'Not authorized, no token' });
    }
};

const admin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(401).json({ message: 'Not authorized as an admin' });
    }
};

module.exports = { protect, admin };
