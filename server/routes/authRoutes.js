const express = require('express');
const router = express.Router();
const { registerUser, loginUser, getProfile, updateProfile, changePassword, logoutAll } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/register', registerUser);
router.post('/login', loginUser);

// Protected Routes
router.get('/me', protect, getProfile); // This was 'me' in original context
router.get('/profile', protect, getProfile); // Alternate
router.put('/profile', protect, updateProfile);
router.put('/password', protect, changePassword);
router.post('/logout-all', protect, logoutAll);

module.exports = router;
