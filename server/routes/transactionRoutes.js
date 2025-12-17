const express = require('express');
const router = express.Router();
const { buyStock, sellStock, getTransactions, addFunds, withdrawFunds, downloadReport, getJournalInsights } = require('../controllers/transactionController');
const { protect } = require('../middleware/authMiddleware');

router.post('/buy', protect, buyStock);
router.post('/sell', protect, sellStock);
router.post('/add-funds', protect, addFunds);
router.post('/withdraw-funds', protect, withdrawFunds);
router.get('/', protect, getTransactions);
router.get('/report', protect, downloadReport);
router.get('/journal', protect, getJournalInsights);

module.exports = router;
