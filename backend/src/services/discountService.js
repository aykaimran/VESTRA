/**
 * Service for discount calculations and validation.
 */

export const calculateSaving = (discount, cartTotal) => {
  if (!discount) return 0;
  
  if (discount.valueType === "percentage") {
    return Math.round(((cartTotal * Number(discount.value)) / 100) * 100) / 100;
  }
  return Math.min(Number(discount.value), cartTotal);
};


export const isDiscountEligible = (discount, cartTotal, date = new Date()) => {
  if (!discount || !discount.isActive) return false;

  const startValid = !discount.startAt || new Date(discount.startAt) <= date;
  const endValid = !discount.endAt || new Date(discount.endAt) >= date;
  
  const limitValid =
    discount.usageLimit === null ||
    discount.usageCount < discount.usageLimit;
    
  const minOrderValid =
    discount.minOrderAmount === null ||
    cartTotal >= Number(discount.minOrderAmount);

  return startValid && endValid && limitValid && minOrderValid;
};
