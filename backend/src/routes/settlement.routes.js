const express = require('express');
const settlementController = require('../controllers/settlement.controller');
const { protect } = require('../middleware/auth.middleware');
const { requireGroupMember } = require('../middleware/role.middleware');
const validate = require('../middleware/validate.middleware');
const { createSettlementValidator } = require('../validators/settlement.validator');

const router = express.Router();

router.use(protect);

router.get('/', settlementController.listSettlements);
router.post('/', createSettlementValidator, validate, settlementController.createSettlement);
router.get('/group/:groupId', requireGroupMember(), settlementController.listGroupSettlements);
router.get('/:settlementId', settlementController.getSettlement);
router.post('/:settlementId/reverse', settlementController.reverseSettlement);

module.exports = router;
