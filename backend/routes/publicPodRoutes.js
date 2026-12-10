const express = require('express');
const rateLimit = require('../middleware/rateLimit');
const { getForm, submitForm } = require('../controllers/publicPodController');

// mounted in app.js WITHOUT protect: /api/public/pod-form
const router = express.Router();

router.get('/:cohortId/:token', rateLimit(60, 10 * 60 * 1000), getForm); // 60 loads / 10 min / IP
router.post('/:cohortId/:token', rateLimit(15, 10 * 60 * 1000), submitForm); // 15 submits / 10 min / IP

module.exports = router;