const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const settlementService = require('../services/settlement.service');

const listSettlements = asyncHandler(async (req, res) => {
  const result = await settlementService.listSettlements(req.user._id, req.query);
  return sendSuccess(res, 200, 'Settlements fetched', result);
});

const listGroupSettlements = asyncHandler(async (req, res) => {
  const result = await settlementService.listSettlements(req.user._id, {
    ...req.query,
    groupId: req.params.groupId,
  });
  return sendSuccess(res, 200, 'Group settlements fetched', result);
});

const createSettlement = asyncHandler(async (req, res) => {
  const settlement = await settlementService.createSettlement(req.user._id, req.body);
  return sendSuccess(res, 201, 'Settlement recorded successfully', { settlement });
});

const getSettlement = asyncHandler(async (req, res) => {
  const settlement = await settlementService.getSettlementById(
    req.params.settlementId,
    req.user._id
  );
  return sendSuccess(res, 200, 'Settlement fetched', { settlement });
});

const reverseSettlement = asyncHandler(async (req, res) => {
  const settlement = await settlementService.reverseSettlement(
    req.params.settlementId,
    req.user._id,
    req.body.reason
  );
  return sendSuccess(res, 200, 'Settlement reversed successfully', { settlement });
});

module.exports = {
  listSettlements,
  listGroupSettlements,
  createSettlement,
  getSettlement,
  reverseSettlement,
};
