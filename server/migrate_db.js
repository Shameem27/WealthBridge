const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const dbConfig = {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: 'wealthbridge'
};

async function migrate() {
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        console.log('Connected to MySQL server.');

        // 7. Add trade_reason and trade_note to transactions
        try {
            await connection.query(`
                ALTER TABLE transactions 
                ADD COLUMN trade_reason ENUM('Long-term growth', 'News-based', 'Technical breakout', 'Emotional decision', 'Random / impulse') DEFAULT NULL,
                ADD COLUMN trade_note TEXT
            `);
            console.log('Added trade_reason and trade_note to transactions table.');
        } catch (err) {
            if (err.code === 'ER_DUP_FIELDNAME') {
                console.log('trade_reason/note already exists in transactions.');
            } else {
                console.error('Error adding transaction columns:', err);
            }
        }

        // 8. Add trade_reason and trade_note to orders
        try {
            await connection.query(`
                ALTER TABLE orders 
                ADD COLUMN trade_reason ENUM('Long-term growth', 'News-based', 'Technical breakout', 'Emotional decision', 'Random / impulse') DEFAULT NULL,
                ADD COLUMN trade_note TEXT
            `);
            console.log('Added trade_reason and trade_note to orders table.');
        } catch (err) {
            if (err.code === 'ER_DUP_FIELDNAME') {
                console.log('trade_reason/note already exists in orders.');
            } else {
                console.error('Error adding order columns:', err);
            }
        }


        // 1. Add wallet_balance to users
        try {
            await connection.query(`
                ALTER TABLE users 
                ADD COLUMN wallet_balance DECIMAL(10, 2) DEFAULT 0.00
            `);
            console.log('Added wallet_balance column to users table.');
        } catch (err) {
            if (err.code === 'ER_DUP_FIELDNAME') {
                console.log('wallet_balance column already exists.');
            } else {
                console.error('Error adding wallet_balance:', err);
            }
        }

        // 2. Update transactions ENUM
        try {
            // Modify ENUM to include 'DEPOSIT' and 'WITHDRAWAL'
            await connection.query(`
                ALTER TABLE transactions 
                MODIFY COLUMN type ENUM('BUY', 'SELL', 'DEPOSIT', 'WITHDRAWAL') NOT NULL
            `);
            console.log('Updated transactions type ENUM.');
            console.log('Updated transactions type ENUM.');
        } catch (err) {
            console.error('Error updating transactions type:', err);
        }

        // 3. Add full_name and phone_number to users
        try {
            await connection.query(`
                ALTER TABLE users 
                ADD COLUMN full_name VARCHAR(255) NOT NULL AFTER user_id,
                ADD COLUMN phone_number VARCHAR(20) AFTER email
            `);
            console.log('Added full_name and phone_number columns to users table.');
        } catch (err) {
            if (err.code === 'ER_DUP_FIELDNAME') {
                console.log('full_name or phone_number column already exists.');
            } else {
                console.error('Error adding columns:', err);
            }
        }

        // 4. Create orders table
        try {
            await connection.query(`
                CREATE TABLE IF NOT EXISTS orders (
                    order_id INT AUTO_INCREMENT PRIMARY KEY,
                    user_id INT NOT NULL,
                    stock_id INT NOT NULL,
                    type ENUM('BUY', 'SELL') NOT NULL,
                    order_type ENUM('MARKET', 'LIMIT', 'STOP_LOSS') NOT NULL,
                    quantity INT NOT NULL,
                    target_price DECIMAL(10, 2),
                    status ENUM('PENDING', 'COMPLETED', 'CANCELLED', 'EXPIRED') DEFAULT 'PENDING',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(user_id),
                    FOREIGN KEY (stock_id) REFERENCES stocks(stock_id)
                )
            `);
            console.log('Created orders table.');
        } catch (err) {
            console.error('Error creating orders table:', err);
        }

        // 5. Create notifications table
        try {
            await connection.query(`
                CREATE TABLE IF NOT EXISTS notifications (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    user_id INT NOT NULL,
                    message TEXT NOT NULL,
                    type ENUM('INFO', 'SUCCESS', 'WARNING', 'ERROR') DEFAULT 'INFO',
                    is_read BOOLEAN DEFAULT FALSE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(user_id)
                )
            `);
            console.log('Created notifications table.');
        } catch (err) {
            console.error('Error creating notifications table:', err);
        }

        // 6a. Add role to users
        try {
            await connection.query(`
                ALTER TABLE users 
                ADD COLUMN role ENUM('user', 'admin') DEFAULT 'user'
            `);
            console.log('Added role column to users table.');
        } catch (err) {
            if (err.code === 'ER_DUP_FIELDNAME') {
                console.log('role column already exists.');
            } else {
                console.error('Error adding role column:', err);
            }
        }

        // 6b. Add token_version to users
        try {
            await connection.query(`
                ALTER TABLE users 
                ADD COLUMN token_version INT DEFAULT 0
            `);
            console.log('Added token_version column to users table.');
        } catch (err) {
            if (err.code === 'ER_DUP_FIELDNAME') {
                console.log('token_version column already exists.');
            } else {
                console.error('Error adding token_version column:', err);
            }
        }

    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        if (connection) await connection.end();
    }
}

migrate();
