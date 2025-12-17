const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Generate Token with Version
const generateToken = (id, role, token_version = 0) => {
    return jwt.sign({ id, role, version: token_version }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
    const { full_name, email, password, phone } = req.body;

    if (!full_name || !email || !password) {
        return res.status(400).json({ message: 'Please provide all mandatory fields' });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ message: 'Invalid email format' });
    }

    // Password validation
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
        return res.status(400).json({
            message: 'Password must be at least 8 characters long and include uppercase, lowercase, number, and special character'
        });
    }

    try {
        const [existingUser] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existingUser.length > 0) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Default role 'user', token_version 0
        const [result] = await db.query(
            'INSERT INTO users (full_name, email, phone_number, password_hash, role, token_version) VALUES (?, ?, ?, ?, ?, ?)',
            [full_name, email, phone || null, hashedPassword, 'user', 0]
        );

        const user = { id: result.insertId, full_name, email, phone_number: phone, role: 'user', token_version: 0 };
        const token = generateToken(user.id, user.role, user.token_version);

        res.status(201).json({
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                phone: user.phone_number,
                role: user.role,
                wallet_balance: "0.00"
            },
            token,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Please provide email and password' });
    }

    try {
        // Hardcoded Admin Login
        if (email === 'admin123@gmail.com' && password === 'Adminwealth@123') {
            const adminUser = {
                user_id: 999999, // Specific ID for admin
                full_name: 'Administrator',
                email: 'admin123@gmail.com',
                phone_number: null,
                role: 'admin',
                wallet_balance: "0.00", // Or fetch from DB if needed, but hardcoded is simpler for "only one credentials" request
                token_version: 0
            };
            const token = generateToken(adminUser.user_id, adminUser.role, adminUser.token_version);
            return res.json({
                user: {
                    id: adminUser.user_id,
                    full_name: adminUser.full_name,
                    email: adminUser.email,
                    phone: adminUser.phone_number,
                    role: adminUser.role,
                    wallet_balance: adminUser.wallet_balance
                },
                token,
            });
        }

        const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        const user = users[0];

        if (user && (await bcrypt.compare(password, user.password_hash))) {
            const token = generateToken(user.user_id, user.role, user.token_version);
            res.json({
                user: {
                    id: user.user_id,
                    full_name: user.full_name,
                    email: user.email,
                    phone: user.phone_number,
                    role: user.role,
                    wallet_balance: user.wallet_balance
                },
                token,
            });
        } else {
            res.status(401).json({ message: 'Invalid credentials' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
const getProfile = async (req, res) => {
    try {
        const [users] = await db.query('SELECT user_id, full_name, email, phone_number, role, wallet_balance FROM users WHERE user_id = ?', [req.user.id]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json(users[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
    const { full_name, phone_number } = req.body;
    try {
        await db.query(
            'UPDATE users SET full_name = ?, phone_number = ? WHERE user_id = ?',
            [full_name, phone_number, req.user.id]
        );
        res.json({ message: 'Profile updated successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Change Password
// @route   PUT /api/auth/password
// @access  Private
const changePassword = async (req, res) => {
    const { old_password, new_password } = req.body;

    // Validate new password strength
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(new_password)) {
        return res.status(400).json({
            message: 'New password must be at least 8 characters long and include uppercase, lowercase, number, and special character'
        });
    }

    try {
        const [users] = await db.query('SELECT * FROM users WHERE user_id = ?', [req.user.id]);
        const user = users[0];

        if (user && (await bcrypt.compare(old_password, user.password_hash))) {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(new_password, salt);

            // Increment token_version to logout all devices (optional, but good security practice on password change)
            // Or typically users expect to stay logged in on current device? 
            // Better to offer "Logout All" separately or auto-logout.
            // Let's just update password for now.

            await db.query(
                'UPDATE users SET password_hash = ? WHERE user_id = ?',
                [hashedPassword, req.user.id]
            );

            res.json({ message: 'Password changed successfully' });
        } else {
            res.status(400).json({ message: 'Incorrect old password' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Logout from all devices
// @route   POST /api/auth/logout-all
// @access  Private
const logoutAll = async (req, res) => {
    try {
        // Increment token_version
        await db.query(
            'UPDATE users SET token_version = token_version + 1 WHERE user_id = ?',
            [req.user.id]
        );
        res.json({ message: 'Logged out from all devices.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { registerUser, loginUser, getProfile, updateProfile, changePassword, logoutAll };
