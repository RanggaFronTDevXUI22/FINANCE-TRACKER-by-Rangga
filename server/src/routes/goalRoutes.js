const express = require('express');
const c = require('../controllers/goalController');

const router = express.Router();

router.get('/', c.getAll);
router.post('/', c.create);
router.put('/:id', c.update);
router.delete('/:id', c.remove);
router.post('/:id/deposits', c.addDeposit);
router.delete('/deposits/:depositId', c.removeDeposit);

module.exports = router;