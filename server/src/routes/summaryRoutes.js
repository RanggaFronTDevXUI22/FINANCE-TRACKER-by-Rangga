const express = require('express');
const c = require('../controllers/summaryController');

const router = express.Router();

router.get('/', c.getSummary);
router.get('/monthly', c.getMonthly);

module.exports = router;
