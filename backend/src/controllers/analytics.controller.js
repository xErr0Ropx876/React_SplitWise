const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const analyticsService = require('../services/analytics.service');

const getDashboard = asyncHandler(async (req, res) => {
  const data = await analyticsService.getDashboardData(req.user._id);
  return sendSuccess(res, 200, 'Dashboard analytics fetched', data);
});

const getPersonalAnalytics = asyncHandler(async (req, res) => {
  const data = await analyticsService.getPersonalAnalytics(req.user._id, req.query);
  return sendSuccess(res, 200, 'Personal analytics fetched', data);
});

const getGroupAnalytics = asyncHandler(async (req, res) => {
  const data = await analyticsService.getGroupAnalytics(
    req.params.groupId,
    req.user._id,
    req.query
  );
  return sendSuccess(res, 200, 'Group analytics fetched', data);
});

const getMonthlyAnalytics = asyncHandler(async (req, res) => {
  const data = await analyticsService.getPersonalAnalytics(req.user._id, req.query);
  return sendSuccess(res, 200, 'Monthly analytics fetched', {
    monthlySpending: data.monthlySpending,
  });
});

const getCategoryAnalytics = asyncHandler(async (req, res) => {
  const data = await analyticsService.getPersonalAnalytics(req.user._id, req.query);
  return sendSuccess(res, 200, 'Category analytics fetched', {
    categoryBreakdown: data.categoryBreakdown,
  });
});

module.exports = {
  getDashboard,
  getPersonalAnalytics,
  getGroupAnalytics,
  getMonthlyAnalytics,
  getCategoryAnalytics,
};
