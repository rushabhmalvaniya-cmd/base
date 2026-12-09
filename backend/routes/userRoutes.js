const express = require('express');
const router = express.Router();
const { listUsers, searchUsers } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

// admin + superadmin only for now (step 4 adds mentor/guide group scoping)
router.use(protect, authorize('admin', 'superadmin'));

router.get('/search', searchUsers); // keep above any '/:id' route
router.get('/', listUsers);

module.exports = router;