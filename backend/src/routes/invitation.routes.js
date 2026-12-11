const express = require('express');
const { body } = require('express-validator');
const invitationController = require('../controllers/invitation.controller');
const { protect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  [
    body('groupId').isMongoId().withMessage('Valid groupId is required'),
    body('invitedEmail').isEmail().withMessage('Valid email is required').normalizeEmail(),
  ],
  validate,
  invitationController.createInvitation
);
router.get('/my', invitationController.getMyInvitations);
router.post('/:token/accept', invitationController.acceptInvitation);
router.post('/:token/reject', invitationController.rejectInvitation);

module.exports = router;
