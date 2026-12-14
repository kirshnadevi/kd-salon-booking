const express = require('express');
const router = express.Router();
const { login, changePassword } = require('../controllers/authController');
const { protect, adminOnly } = require('../middleware/auth');

router.post('/login', login);
router.patch('/change-password', protect, adminOnly, changePassword);

module.exports = router;