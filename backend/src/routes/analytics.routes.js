const express = require('express');
const analyticsController = require('../controllers/analytics.controller');
const { protect } = require('../middleware/auth.middleware');
const { requireGroupMember } = require('../middleware/role.middleware');

const router = express.Router();

router.use(protect);

router.get('/dashboard', analyticsController.getDashboard);
router.get('/personal', analyticsController.getPersonalAnalytics);
router.get('/group/:groupId', requireGroupMember(), analyticsController.getGroupAnalytics);
router.get('/monthly', analyticsController.getMonthlyAnalytics);
router.get('/categories', analyticsController.getCategoryAnalytics);

module.exports = router;
