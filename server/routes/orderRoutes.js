const express = require('express');
const router = express.Router();
const { createOrder, getOrders, simulatePriceUpdate } = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, createOrder);
router.get('/', protect, getOrders);
router.post('/simulate-price', simulatePriceUpdate); // Public for easier testing or protect? Let's keep public for now or same logic.

module.exports = router;
