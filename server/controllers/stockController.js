const db = require('../config/db');

// @desc    Get all stocks
// @route   GET /api/stocks
// @access  Public
const getStocks = async (req, res) => {
    try {
        const [stocks] = await db.query('SELECT * FROM stocks');
        res.json(stocks);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Get stock by ID
// @route   GET /api/stocks/:id
// @access  Public
const getStockById = async (req, res) => {
    try {
        const [stocks] = await db.query('SELECT * FROM stocks WHERE stock_id = ?', [req.params.id]);
        if (stocks.length === 0) {
            return res.status(404).json({ message: 'Stock not found' });
        }
        res.json(stocks[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Create a new stock
// @route   POST /api/stocks
// @access  Private/Admin
const createStock = async (req, res) => {
    const { symbol, name, sector, current_price, change_percent } = req.body;

    if (!symbol || !name || !current_price) {
        return res.status(400).json({ message: 'Please provide symbol, name, and price' });
    }

    try {
        const [result] = await db.query(
            'INSERT INTO stocks (symbol, name, sector, current_price, change_percent) VALUES (?, ?, ?, ?, ?)',
            [symbol, name, sector, current_price, change_percent || 0.00]
        );
        res.status(201).json({ message: 'Stock created', stock_id: result.insertId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to create stock' });
    }
};

// @desc    Update stock
// @route   PUT /api/stocks/:id
// @access  Private/Admin
const updateStock = async (req, res) => {
    const { symbol, name, sector, current_price, change_percent } = req.body;

    try {
        await db.query(
            'UPDATE stocks SET symbol = ?, name = ?, sector = ?, current_price = ?, change_percent = ? WHERE stock_id = ?',
            [symbol, name, sector, current_price, change_percent, req.params.id]
        );
        res.json({ message: 'Stock updated successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to update stock' });
    }
};

module.exports = { getStocks, getStockById, createStock, updateStock };
