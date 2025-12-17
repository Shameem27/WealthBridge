const db = require('../config/db');
const { performBuy, performSell } = require('../utils/tradeHelper');
const { createNotification } = require('./notificationController');

// @desc    Add funds to wallet
// @route   POST /api/transactions/add-funds
// @access  Private
const addFunds = async (req, res) => {
    const { amount } = req.body;
    const user_id = req.user.id;

    if (!amount || amount <= 0) {
        return res.status(400).json({ message: 'Please provide a valid amount' });
    }

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        // 1. Update User Balance
        await connection.query(
            'UPDATE users SET wallet_balance = wallet_balance + ? WHERE user_id = ?',
            [amount, user_id]
        );

        // 2. Record Transaction
        await connection.query(
            'INSERT INTO transactions (user_id, stock_id, type, quantity, price) VALUES (?, ?, ?, ?, ?)',
            [user_id, null, 'DEPOSIT', 0, amount]
        );

        await connection.commit();

        await createNotification(user_id, `Added $${amount} to wallet`, 'SUCCESS');

        // Get updated balance
        const [users] = await connection.query('SELECT wallet_balance FROM users WHERE user_id = ?', [user_id]);

        res.status(200).json({
            message: 'Funds added successfully',
            wallet_balance: users[0].wallet_balance
        });

    } catch (error) {
        if (connection) await connection.rollback();
        console.error(error);
        res.status(500).json({ message: 'Transaction failed' });
    } finally {
        if (connection) connection.release();
    }
};

// @desc    Buy a stock
// @route   POST /api/transactions/buy
// @access  Private
const buyStock = async (req, res) => {
    const { stock_id, quantity, price } = req.body;
    const user_id = req.user.id;

    if (!stock_id || !quantity || !price) {
        return res.status(400).json({ message: 'Please provide all fields' });
    }

    try {
        const result = await performBuy(user_id, stock_id, quantity, price);
        if (result.success) {
            res.status(201).json({
                message: 'Stock purchased successfully',
                wallet_balance: result.wallet_balance
            });
        }
    } catch (error) {
        console.error(error);
        if (error.message === 'Insufficient funds') {
            return res.status(400).json({ message: 'Insufficient funds' });
        }
        res.status(500).json({ message: 'Transaction failed' });
    }
};

// @desc    Sell a stock
// @route   POST /api/transactions/sell
// @access  Private
const sellStock = async (req, res) => {
    const { stock_id, quantity, price } = req.body;
    const user_id = req.user.id;

    if (!stock_id || !quantity || !price) {
        return res.status(400).json({ message: 'Please provide all fields' });
    }

    try {
        const result = await performSell(user_id, stock_id, quantity, price);
        if (result.success) {
            res.status(201).json({
                message: 'Stock sold successfully',
                wallet_balance: result.wallet_balance
            });
        } else {
            res.status(400).json({ message: result.message });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Transaction failed' });
    }
};

// @desc    Get transaction history
// @route   GET /api/transactions
// @access  Private
const getTransactions = async (req, res) => {
    const user_id = req.user.id;
    try {
        const [transactions] = await db.query(
            `SELECT t.*, s.symbol, s.name 
             FROM transactions t 
             LEFT JOIN stocks s ON t.stock_id = s.stock_id 
             WHERE t.user_id = ? 
             ORDER BY t.timestamp DESC`,
            [user_id]
        );
        res.json(transactions);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Download transaction report
// @route   GET /api/transactions/report
// @access  Private
const downloadReport = async (req, res) => {
    const user_id = req.user.id;
    try {
        const [transactions] = await db.query(
            `SELECT t.timestamp, t.type, s.symbol, t.quantity, t.price 
             FROM transactions t 
             LEFT JOIN stocks s ON t.stock_id = s.stock_id 
             WHERE t.user_id = ? 
             ORDER BY t.timestamp DESC`,
            [user_id]
        );

        // CSV Header
        let csv = 'Date,Type,Symbol,Quantity,Price,Total\n';

        // CSV Body
        transactions.forEach(t => {
            const date = new Date(t.timestamp).toISOString().split('T')[0];
            const symbol = t.symbol || '-';
            const total = (parseFloat(t.price) * parseFloat(t.quantity)).toFixed(2);
            csv += `${date},${t.type},${symbol},${t.quantity},${t.price},${total}\n`;
        });

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=report.csv');
        res.status(200).send(csv);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Withdraw funds from wallet
// @route   POST /api/transactions/withdraw-funds
// @access  Private
const withdrawFunds = async (req, res) => {
    const { amount } = req.body;
    const user_id = req.user.id;

    if (!amount || amount <= 0) {
        return res.status(400).json({ message: 'Please provide a valid amount' });
    }

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        // 1. Check User Balance
        const [users] = await connection.query('SELECT wallet_balance FROM users WHERE user_id = ?', [user_id]);
        if (users.length === 0 || users[0].wallet_balance < amount) {
            await connection.rollback();
            return res.status(400).json({ message: 'Insufficient funds' });
        }

        // 2. Update User Balance (Deduct)
        await connection.query(
            'UPDATE users SET wallet_balance = wallet_balance - ? WHERE user_id = ?',
            [amount, user_id]
        );

        // 3. Record Transaction
        await connection.query(
            'INSERT INTO transactions (user_id, stock_id, type, quantity, price) VALUES (?, ?, ?, ?, ?)',
            [user_id, null, 'WITHDRAWAL', 0, amount]
        );

        await connection.commit();

        await createNotification(user_id, `Withdrawn $${amount} from wallet`, 'SUCCESS');

        // Get updated balance
        const [updatedUser] = await connection.query('SELECT wallet_balance FROM users WHERE user_id = ?', [user_id]);

        res.status(200).json({
            message: 'Funds withdrawn successfully',
            wallet_balance: updatedUser[0].wallet_balance
        });

    } catch (error) {
        if (connection) await connection.rollback();
        console.error(error);
        res.status(500).json({ message: 'Transaction failed' });
    } finally {
        if (connection) connection.release();
    }
};

// @desc    Get trade journal insights
// @route   GET /api/transactions/journal
// @access  Private
const getJournalInsights = async (req, res) => {
    const user_id = req.user.id;
    try {
        // 1. Buy Insights: analyze performance of stocks bought with specific reasons
        const [buys] = await db.query(
            `SELECT t.trade_reason, t.quantity, t.price as buy_price, s.current_price, s.symbol 
             FROM transactions t
             JOIN stocks s ON t.stock_id = s.stock_id
             WHERE t.user_id = ? AND t.type = 'BUY' AND t.trade_reason IS NOT NULL`,
            [user_id]
        );

        const buyStats = {};
        buys.forEach(buy => {
            const reason = buy.trade_reason;
            if (!buyStats[reason]) {
                buyStats[reason] = { totalInvested: 0, currentValue: 0, count: 0 };
            }
            const invested = parseFloat(buy.quantity) * parseFloat(buy.buy_price);
            const current = parseFloat(buy.quantity) * parseFloat(buy.current_price);

            buyStats[reason].totalInvested += invested;
            buyStats[reason].currentValue += current;
            buyStats[reason].count += 1;
        });

        // Calculate Return %
        Object.keys(buyStats).forEach(reason => {
            const stats = buyStats[reason];
            stats.returnPercent = ((stats.currentValue - stats.totalInvested) / stats.totalInvested) * 100;
        });

        // 2. Sell Insights: analyze reasons for selling (Frequency for now)
        const [sells] = await db.query(
            `SELECT t.trade_reason, COUNT(*) as count, SUM(t.quantity * t.price) as total_sold_value
             FROM transactions t
             WHERE t.user_id = ? AND t.type = 'SELL' AND t.trade_reason IS NOT NULL
             GROUP BY t.trade_reason`,
            [user_id]
        );

        res.json({
            buyPerformance: buyStats,
            sellStats: sells
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to fetch journal insights' });
    }
};

module.exports = { buyStock, sellStock, getTransactions, addFunds, withdrawFunds, downloadReport, getJournalInsights };
