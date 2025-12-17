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

async function check() {
    const conn = await mysql.createConnection(dbConfig);
    try {
        const [rows] = await conn.query("SHOW COLUMNS FROM users LIKE 'token_version'");
        if (rows.length > 0) {
            console.log('VERIFICATION_SUCCESS: token_version exists');
        } else {
            console.error('VERIFICATION_FAILED: token_version missing');
        }
    } catch (e) {
        console.error(e);
    } finally {
        conn.end();
    }
}
check();
