const UNIT_FACTORS = {
  kg: 1,
  quintal: 100,
  ton: 1000,
};

const toKg = (quantity, unit = 'kg') => {
  const qty = Number(quantity);
  if (Number.isNaN(qty) || qty < 0) return 0;
  const factor = UNIT_FACTORS[unit] || 1;
  return Number((qty * factor).toFixed(2));
};

const fromKg = (quantityKg, unit = 'kg') => {
  const qty = Number(quantityKg);
  if (Number.isNaN(qty) || qty < 0) return 0;
  const factor = UNIT_FACTORS[unit] || 1;
  return Number((qty / factor).toFixed(2));
};

module.exports = {
  UNIT_FACTORS,
  toKg,
  fromKg,
};
