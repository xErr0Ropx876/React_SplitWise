const express = require('express');
const groupController = require('../controllers/group.controller');
const { protect } = require('../middleware/auth.middleware');
const { requireGroupMember, requireGroupAdmin } = require('../middleware/role.middleware');
const validate = require('../middleware/validate.middleware');
const upload = require('../middleware/upload.middleware');
const {
  createGroupValidator,
  updateGroupValidator,
  addMemberValidator,
} = require('../validators/group.validator');

const router = express.Router();

router.use(protect);

router.get('/', groupController.listGroups);
router.post('/', createGroupValidator, validate, groupController.createGroup);

router.get('/:groupId', requireGroupMember(), groupController.getGroup);
router.put(
  '/:groupId',
  requireGroupAdmin(),
  upload.single('coverImage'),
  updateGroupValidator,
  validate,
  groupController.updateGroup
);
router.delete('/:groupId', requireGroupAdmin(), groupController.archiveGroup);

router.post(
  '/:groupId/members',
  requireGroupAdmin(),
  addMemberValidator,
  validate,
  groupController.addMember
);
router.delete('/:groupId/members/:userId', requireGroupAdmin(), groupController.removeMember);
router.patch(
  '/:groupId/members/:userId/role',
  requireGroupAdmin(),
  groupController.updateMemberRole
);

router.get('/:groupId/balances', requireGroupMember(), groupController.getBalances);
router.get('/:groupId/activity', requireGroupMember(), groupController.getActivity);

module.exports = router;
