const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const dbConfig = {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
};

async function fixDatabase() {
    let connection;
    try {
        connection = await mysql.createConnection(dbConfig);
        console.log('Connected to MySQL server.');

        await connection.query(`USE wealthbridge`);

        // Alter table to make stock_id nullable
        console.log('Altering transactions table...');
        await connection.query('ALTER TABLE transactions MODIFY stock_id INT NULL');
        console.log('Successfully altered transactions table: stock_id is now NULLABLE.');

    } catch (error) {
        console.error('Error fixing database:', error);
    } finally {
        if (connection) await connection.end();
    }
}

fixDatabase();
