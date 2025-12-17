const db = require('../config/db');

// @desc    Get user portfolio
// @route   GET /api/portfolio
// @access  Private
const getPortfolio = async (req, res) => {
    const user_id = req.user.id;

    try {
        const [portfolio] = await db.query(
            `SELECT p.*, s.symbol, s.name, s.current_price, s.sector, s.change_percent 
             FROM portfolio p 
             JOIN stocks s ON p.stock_id = s.stock_id 
             WHERE p.user_id = ?`,
            [user_id]
        );
        res.json(portfolio);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { getPortfolio };
