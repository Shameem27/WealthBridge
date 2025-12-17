const db = require('../config/db');
const { createNotification } = require('../controllers/notificationController');

const performBuy = async (user_id, stock_id, quantity, price, reason = null, note = null) => {
    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const totalCost = parseFloat(quantity) * parseFloat(price);

        // Check Wallet Balance
        const [users] = await connection.query('SELECT wallet_balance FROM users WHERE user_id = ?', [user_id]);
        if (users[0].wallet_balance < totalCost) {
            await connection.rollback();
            return { success: false, message: 'Insufficient funds' };
        }

        // Deduct Funds
        await connection.query(
            'UPDATE users SET wallet_balance = wallet_balance - ? WHERE user_id = ?',
            [totalCost, user_id]
        );

        // Record Transaction
        await connection.query(
            'INSERT INTO transactions (user_id, stock_id, type, quantity, price, trade_reason, trade_note) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [user_id, stock_id, 'BUY', quantity, price, reason, note]
        );

        // Update Portfolio
        const [portfolio] = await connection.query(
            'SELECT * FROM portfolio WHERE user_id = ? AND stock_id = ?',
            [user_id, stock_id]
        );

        if (portfolio.length > 0) {
            const currentQty = portfolio[0].quantity;
            const currentAvgPrice = parseFloat(portfolio[0].average_price);
            const newQty = currentQty + parseInt(quantity);
            const newAvgPrice = ((currentQty * currentAvgPrice) + (parseInt(quantity) * parseFloat(price))) / newQty;

            await connection.query(
                'UPDATE portfolio SET quantity = ?, average_price = ? WHERE user_id = ? AND stock_id = ?',
                [newQty, newAvgPrice, user_id, stock_id]
            );
        } else {
            await connection.query(
                'INSERT INTO portfolio (user_id, stock_id, quantity, average_price) VALUES (?, ?, ?, ?)',
                [user_id, stock_id, quantity, price]
            );
        }

        await connection.commit();

        // Notification
        await createNotification(user_id, `Successfully bought ${quantity} shares of stock ID ${stock_id} at $${price}`, 'SUCCESS');

        // Get updated balance
        const [updatedUser] = await connection.query('SELECT wallet_balance FROM users WHERE user_id = ?', [user_id]);
        return { success: true, wallet_balance: updatedUser[0].wallet_balance };

    } catch (error) {
        if (connection) await connection.rollback();
        throw error;
    } finally {
        if (connection) connection.release();
    }
};

const performSell = async (user_id, stock_id, quantity, price, reason = null, note = null) => {
    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const totalRevenue = parseFloat(quantity) * parseFloat(price);

        // Check ownership
        const [portfolio] = await connection.query(
            'SELECT * FROM portfolio WHERE user_id = ? AND stock_id = ?',
            [user_id, stock_id]
        );

        if (portfolio.length === 0 || portfolio[0].quantity < quantity) {
            await connection.rollback();
            return { success: false, message: 'Insufficient quantity to sell' };
        }

        // Add Funds
        await connection.query(
            'UPDATE users SET wallet_balance = wallet_balance + ? WHERE user_id = ?',
            [totalRevenue, user_id]
        );

        // Record Transaction
        await connection.query(
            'INSERT INTO transactions (user_id, stock_id, type, quantity, price, trade_reason, trade_note) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [user_id, stock_id, 'SELL', quantity, price, reason, note]
        );

        // Update Portfolio
        const newQty = portfolio[0].quantity - parseInt(quantity);
        if (newQty === 0) {
            await connection.query(
                'DELETE FROM portfolio WHERE user_id = ? AND stock_id = ?',
                [user_id, stock_id]
            );
        } else {
            await connection.query(
                'UPDATE portfolio SET quantity = ? WHERE user_id = ? AND stock_id = ?',
                [newQty, user_id, stock_id]
            );
        }

        await connection.commit();

        // Notification
        await createNotification(user_id, `Successfully sold ${quantity} shares of stock ID ${stock_id} at $${price}`, 'SUCCESS');

        // Get updated balance
        const [updatedUser] = await connection.query('SELECT wallet_balance FROM users WHERE user_id = ?', [user_id]);
        return { success: true, wallet_balance: updatedUser[0].wallet_balance };

    } catch (error) {
        if (connection) await connection.rollback();
        throw error;
    } finally {
        if (connection) connection.release();
    }
};

module.exports = { performBuy, performSell };
