const express = require('express');
const router = express.Router();
const { login, me, updateMe, register } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

router.post('/login', login);
router.get('/me', protect, me);
router.patch('/me', protect, updateMe);
router.post('/register', protect, authorize('admin', 'superadmin'), register);

module.exports = router;