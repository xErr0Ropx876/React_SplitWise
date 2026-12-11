const { ApiError } = require('../utils/apiResponse');

/**
 * Allocates remainder paise deterministically using the largest-remainder (Hamilton) method.
 * @param {number} totalAmountPaise - Positive integer total in paise
 * @param {number[]} weights - Non-negative numeric weights
 * @param {number} totalWeight - Positive sum of weights
 * @returns {number[]} Integer paise shares summing exactly to totalAmountPaise
 */
const allocateByWeights = (totalAmountPaise, weights, totalWeight) => {
  const allocations = weights.map((weight, index) => {
    const exact = (totalAmountPaise * weight) / totalWeight;
    const floored = Math.floor(exact);
    return {
      index,
      floored,
      remainder: exact - floored,
    };
  });

  const flooredSum = allocations.reduce((sum, item) => sum + item.floored, 0);
  let remaining = totalAmountPaise - flooredSum;

  // Sort by largest fractional remainder, then by original index for determinism
  const byRemainder = [...allocations].sort((a, b) => {
    if (Math.abs(b.remainder - a.remainder) > 1e-12) {
      return b.remainder - a.remainder;
    }
    return a.index - b.index;
  });

  for (let i = 0; i < remaining; i += 1) {
    byRemainder[i].floored += 1;
  }

  // Restore original order
  allocations.sort((a, b) => a.index - b.index);
  return allocations.map((a) => a.floored);
};

/**
 * Computes and validates participant shares in integer paise.
 * @param {Object} params
 * @param {number} params.totalAmountPaise
 * @param {'equal'|'exact'|'percentage'|'shares'} params.splitType
 * @param {Array<{userId: string, shareAmountPaise?: number, percentage?: number, shareUnits?: number}>} params.participants
 * @returns {Array<{userId: string, shareAmountPaise: number, percentage?: number, shareUnits?: number}>}
 */
const calculateSplits = ({ totalAmountPaise, splitType, participants }) => {
  if (!Number.isInteger(totalAmountPaise) || totalAmountPaise <= 0) {
    throw new ApiError(400, 'Total amount must be a positive integer in paise');
  }

  if (!Array.isArray(participants) || participants.length === 0) {
    throw new ApiError(400, 'At least one participant is required');
  }

  const seenIds = new Set();
  for (const p of participants) {
    const id = String(p.userId);
    if (!id) {
      throw new ApiError(400, 'Each participant must have a valid userId');
    }
    if (seenIds.has(id)) {
      throw new ApiError(400, 'Duplicate participants are not allowed');
    }
    seenIds.add(id);
  }

  const n = participants.length;

  switch (splitType) {
    case 'equal': {
      const baseShare = Math.floor(totalAmountPaise / n);
      const remainder = totalAmountPaise % n;
      return participants.map((p, idx) => ({
        userId: p.userId,
        shareAmountPaise: baseShare + (idx < remainder ? 1 : 0),
      }));
    }

    case 'exact': {
      let sum = 0;
      const result = participants.map((p) => {
        const amount = Number(p.shareAmountPaise);
        if (!Number.isInteger(amount) || amount < 0) {
          throw new ApiError(
            400,
            'Exact split amounts must be non-negative integers in paise'
          );
        }
        sum += amount;
        return {
          userId: p.userId,
          shareAmountPaise: amount,
        };
      });

      if (sum !== totalAmountPaise) {
        throw new ApiError(
          400,
          `Exact split total (${sum} paise) must equal expense total (${totalAmountPaise} paise)`
        );
      }
      return result;
    }

    case 'percentage': {
      const percentages = participants.map((p) => {
        const pct = Number(p.percentage);
        if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
          throw new ApiError(400, 'Each percentage must be between 0 and 100');
        }
        return pct;
      });

      const pctSum = percentages.reduce((acc, v) => acc + v, 0);
      if (Math.abs(pctSum - 100) > 1e-4) {
        throw new ApiError(400, `Percentages must total 100% (got ${pctSum}%)`);
      }

      const sharesPaise = allocateByWeights(totalAmountPaise, percentages, pctSum);
      return participants.map((p, idx) => ({
        userId: p.userId,
        shareAmountPaise: sharesPaise[idx],
        percentage: percentages[idx],
      }));
    }

    case 'shares': {
      const units = participants.map((p) => {
        const unit = Number(p.shareUnits);
        if (!Number.isFinite(unit) || unit < 0) {
          throw new ApiError(400, 'Share units must be non-negative numbers');
        }
        return unit;
      });

      const totalUnits = units.reduce((acc, v) => acc + v, 0);
      if (totalUnits <= 0) {
        throw new ApiError(400, 'Total share units must be greater than zero');
      }

      const sharesPaise = allocateByWeights(totalAmountPaise, units, totalUnits);
      return participants.map((p, idx) => ({
        userId: p.userId,
        shareAmountPaise: sharesPaise[idx],
        shareUnits: units[idx],
      }));
    }

    default:
      throw new ApiError(400, `Unsupported split type: ${splitType}`);
  }
};

module.exports = {
  calculateSplits,
  allocateByWeights,
};
