const express = require('express');
const userController = require('../controllers/user.controller');
const { protect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const upload = require('../middleware/upload.middleware');
const {
  changePasswordValidator,
  updateProfileValidator,
} = require('../validators/auth.validator');

const router = express.Router();

router.use(protect);

router.get('/me', userController.getProfile);
router.put('/me', updateProfileValidator, validate, userController.updateProfile);
router.put('/change-password', changePasswordValidator, validate, userController.changePassword);
router.post('/profile-image', upload.single('image'), userController.uploadProfileImage);

module.exports = router;
