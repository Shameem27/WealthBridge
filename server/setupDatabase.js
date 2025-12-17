const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const dbConfig = {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
};

async function setupDatabase() {
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        console.log('Connected to MySQL server.');

        // Create Database
        await connection.query(`CREATE DATABASE IF NOT EXISTS wealthbridge`);
        console.log('Database "wealthbridge" created or already exists.');

        await connection.query(`USE wealthbridge`);

        // Create Users Table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS users (
                user_id INT AUTO_INCREMENT PRIMARY KEY,
                full_name VARCHAR(255) NOT NULL,
                email VARCHAR(255) NOT NULL UNIQUE,
                phone_number VARCHAR(20),
                password_hash VARCHAR(255) NOT NULL,
                role ENUM('user', 'admin') DEFAULT 'user',
                wallet_balance DECIMAL(10, 2) DEFAULT 0.00,
                token_version INT DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('Table "users" created.');

        // Create Stocks Table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS stocks (
                stock_id INT AUTO_INCREMENT PRIMARY KEY,
                symbol VARCHAR(10) NOT NULL UNIQUE,
                name VARCHAR(100) NOT NULL,
                sector VARCHAR(50),
                current_price DECIMAL(10, 2) NOT NULL,
                change_percent DECIMAL(5, 2) NOT NULL
            )
        `);
        console.log('Table "stocks" created.');

        // Create Transactions Table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS transactions (
                transaction_id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                stock_id INT,
                type ENUM('BUY', 'SELL', 'DEPOSIT', 'WITHDRAWAL') NOT NULL,
                quantity INT DEFAULT 0,
                price DECIMAL(10, 2) NOT NULL,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(user_id),
                FOREIGN KEY (stock_id) REFERENCES stocks(stock_id)
            )
        `);
        console.log('Table "transactions" created.');

        // Create Portfolio Table
        await connection.query(`
            CREATE TABLE IF NOT EXISTS portfolio (
                portfolio_id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                stock_id INT NOT NULL,
                quantity INT NOT NULL DEFAULT 0,
                average_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
                FOREIGN KEY (user_id) REFERENCES users(user_id),
                FOREIGN KEY (stock_id) REFERENCES stocks(stock_id),
                UNIQUE(user_id, stock_id)
            )
        `);
        console.log('Table "portfolio" created.');

        // Seed Stocks
        const [rows] = await connection.query('SELECT COUNT(*) as count FROM stocks');
        if (rows[0].count === 0) {
            console.log('Seeding stocks...');
            const sectors = ['Technology', 'Finance', 'Healthcare', 'Energy', 'Consumer'];
            const stocks = [];

            // Generate 150+ mock stocks
            for (let i = 1; i <= 150; i++) {
                const symbol = `STK${i}`;
                const name = `Stock ${i}`;
                const sector = sectors[Math.floor(Math.random() * sectors.length)];
                const price = (Math.random() * 1000 + 10).toFixed(2);
                const change = (Math.random() * 10 - 5).toFixed(2);
                stocks.push(`('${symbol}', '${name}', '${sector}', ${price}, ${change})`);
            }

            const chunkCheck = 50;
            for (let i = 0; i < stocks.length; i += chunkCheck) {
                const chunk = stocks.slice(i, i + chunkCheck);
                await connection.query(`
                    INSERT INTO stocks (symbol, name, sector, current_price, change_percent)
                    VALUES ${chunk.join(', ')}
                `);
            }
            console.log('Seeding completed.');
        } else {
            console.log('Stocks already seeded.');
        }

    } catch (error) {
        console.error('Error setting up database:', error);
    } finally {
        if (connection) await connection.end();
    }
}

setupDatabase();
