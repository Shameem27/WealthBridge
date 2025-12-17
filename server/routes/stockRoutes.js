const express = require('express');
const router = express.Router();
const { getStocks, getStockById, createStock, updateStock } = require('../controllers/stockController');
const { protect, admin } = require('../middleware/authMiddleware');

router.get('/', getStocks);
router.get('/:id', getStockById);

// Admin Routes
router.post('/', protect, admin, createStock);
router.put('/:id', protect, admin, updateStock);

module.exports = router;
