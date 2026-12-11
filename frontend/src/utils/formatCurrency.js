export const formatINR = (paise = 0) => {
  const safePaise = Number.isFinite(Number(paise)) ? Math.round(Number(paise)) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safePaise / 100);
};

export const rupeesToPaise = (rupees) => {
  const num = Number(rupees);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
};

export const paiseToRupees = (paise) => {
  const num = Number(paise);
  if (!Number.isFinite(num)) return 0;
  return Number((num / 100).toFixed(2));
};
