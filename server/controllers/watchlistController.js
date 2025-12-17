const db = require('../config/db');

// @desc    Get user's watchlist
// @route   GET /api/watchlist
// @access  Private
const getWatchlist = async (req, res) => {
    try {
        const [watchlist] = await db.query(
            `SELECT w.watchlist_id, w.stock_id, w.added_at, 
                    s.symbol, s.name, s.sector, s.current_price, s.change_percent 
             FROM watchlist w 
             JOIN stocks s ON w.stock_id = s.stock_id 
             WHERE w.user_id = ?`,
            [req.user.id]
        );
        res.json(watchlist);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Add stock to watchlist
// @route   POST /api/watchlist
// @access  Private
const addToWatchlist = async (req, res) => {
    const { stock_id } = req.body;

    if (!stock_id) {
        return res.status(400).json({ message: 'Please provide stock_id' });
    }

    try {
        // Check if stock exists
        const [stock] = await db.query('SELECT * FROM stocks WHERE stock_id = ?', [stock_id]);
        if (stock.length === 0) {
            return res.status(404).json({ message: 'Stock not found' });
        }

        // Check if already in watchlist
        const [exists] = await db.query(
            'SELECT * FROM watchlist WHERE user_id = ? AND stock_id = ?',
            [req.user.id, stock_id]
        );

        if (exists.length > 0) {
            return res.status(400).json({ message: 'Stock already in watchlist' });
        }

        await db.query(
            'INSERT INTO watchlist (user_id, stock_id) VALUES (?, ?)',
            [req.user.id, stock_id]
        );

        res.status(201).json({ message: 'Stock added to watchlist' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Remove stock from watchlist
// @route   DELETE /api/watchlist/:stockId
// @access  Private
const removeFromWatchlist = async (req, res) => {
    try {
        const stock_id = req.params.stockId;

        const [result] = await db.query(
            'DELETE FROM watchlist WHERE user_id = ? AND stock_id = ?',
            [req.user.id, stock_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Stock not found in watchlist' });
        }

        res.json({ message: 'Stock removed from watchlist' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { getWatchlist, addToWatchlist, removeFromWatchlist };
