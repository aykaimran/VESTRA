/**
 * Discount service containing database query operations for shop discounts,
 * including creating, updating, deleting, and validating discount coupons.
 */

import { QueryTypes } from "sequelize";
import sequelize from "../config/db.js";
import { throwError } from "./errorService.js";
import { MAX_PAGINATION_LIMIT } from "../constants/index.js";

const DISCOUNT_COLUMNS = `
  id AS id, name, description, type, code,
  valueType, value,
  minOrderAmount,
  usageLimit, usageCount,
  startAt, endAt,
  isActive, createdAt, updatedAt
`;

const LIST_SQL = `SELECT ${DISCOUNT_COLUMNS} FROM Discounts ORDER BY id DESC`;
const ONE_SQL = `SELECT ${DISCOUNT_COLUMNS} FROM Discounts WHERE id = :id`;
const IMPACT_SQL = `
  SELECT COALESCE(SUM(discountAmount), 0) AS impact FROM Orders WHERE status != 'cancelled'
`;

const ACTIVE_WINDOW = `
  isActive = 1
  AND (startAt IS NULL OR startAt <= NOW())
  AND (endAt   IS NULL OR endAt   >= NOW())
  AND (usageLimit IS NULL OR usageCount < usageLimit)
`;

const ELIGIBLE_COND = `${ACTIVE_WINDOW}
  AND (minOrderAmount IS NULL OR minOrderAmount <= :cartTotal)
`;

const shape = (row) => ({
  ...row,
  value: Number(row.value),
  minOrderAmount:
    row.minOrderAmount === null ? null : Number(row.minOrderAmount),
  isActive: Boolean(row.isActive),
});

const isDuplicateCode = (error) =>
  error?.original?.code === "ER_DUP_ENTRY" ||
  error?.parent?.code === "ER_DUP_ENTRY";

const calculateSaving = (discount, cartTotal) => {
  if (!discount) return 0;

  if (discount.valueType === "percentage") {
    return Math.round(((cartTotal * Number(discount.value)) / 100) * 100) / 100;
  }
  return Math.min(Number(discount.value), cartTotal);
};

const isDiscountEligible = (discount, cartTotal, date = new Date()) => {
  if (!discount || !discount.isActive) return false;

  const startValid = !discount.startAt || new Date(discount.startAt) <= date;
  const endValid = !discount.endAt || new Date(discount.endAt) >= date;

  const limitValid =
    discount.usageLimit === null || discount.usageCount < discount.usageLimit;

  const minOrderValid =
    discount.minOrderAmount === null ||
    cartTotal >= Number(discount.minOrderAmount);

  return startValid && endValid && limitValid && minOrderValid;
};

const getDiscounts = async (
  cursor,
  type,
  limit = MAX_PAGINATION_LIMIT,
  search = "",
) => {
  const conditions = ["id > :cursor"];
  const replacements = {
    cursor: cursor,
    limit: limit + 1,
  };

  if (search) {
    conditions.push("(name LIKE :search OR code LIKE :search)");
    replacements.search = `%${search}%`;
  }
  if (type) {
    conditions.push("type = :type");
    replacements.type = type;
  }

  const whereClause = conditions.join(" AND ");

  const rows = await sequelize.query(
    `SELECT ${DISCOUNT_COLUMNS} FROM Discounts WHERE ${whereClause} ORDER BY id ASC LIMIT :limit`,
    {
      replacements,
      type: QueryTypes.SELECT,
    },
  );

  return { rows: rows.map(shape) };
};

const readDiscount = async (id) => {
  const [row] = await sequelize.query(ONE_SQL, {
    replacements: { id },
    type: QueryTypes.SELECT,
  });
  return row ? shape(row) : null;
};

const createDiscount = async (body) => {
  try {
    const [id] = await sequelize.query(
      `INSERT INTO Discounts
         (name, description, type, code, valueType, value,
          minOrderAmount, usageLimit, startAt, endAt, isActive)
       VALUES
         (:name, :description, :type, :code, :valueType, :value,
          :minOrderAmount, :usageLimit, :startAt, :endAt, :isActive)`,
      {
        replacements: {
          name: body.name,
          description: body.description || null,
          type: body.type,
          code: body.type === "coupon" ? body.code : null,
          valueType: body.valueType,
          value: body.value,
          minOrderAmount: body.minOrderAmount,
          usageLimit: body.usageLimit,
          startAt: body.startAt,
          endAt: body.endAt,
          isActive: body.isActive,
        },
        type: QueryTypes.INSERT,
      },
    );

    return await readDiscount(id);
  } catch (error) {
    if (isDuplicateCode(error)) {
      throwError(409, `The code ${body.code} is already in use`);
    }
    throw error;
  }
};

const COLUMN_OF = {
  name: "name",
  description: "description",
  type: "type",
  code: "code",
  valueType: "valueType",
  value: "value",
  minOrderAmount: "minOrderAmount",
  usageLimit: "usageLimit",
  startAt: "startAt",
  endAt: "endAt",
  isActive: "isActive",
};

const updateDiscount = async (id, body) => {
  const existing = await readDiscount(id);
  if (!existing) throwError(404, "Discount not found");

  const merged = { ...existing, ...body };

  if (merged.valueType === "percentage" && Number(merged.value) > 100) {
    throwError(400, "A percentage discount cannot be more than 100%");
  }

  if (merged.type === "coupon" && !merged.code) {
    throwError(400, "A coupon needs a code");
  }

  const changes = { ...body };
  if (changes.type === "automatic") changes.code = null;

  const fields = Object.keys(changes).filter((key) => key in COLUMN_OF);
  if (fields.length === 0) {
    throwError(400, "Send at least one field to change");
  }

  try {
    await sequelize.query(
      `UPDATE Discounts SET ${fields
        .map((key) => `${COLUMN_OF[key]} = :${key}`)
        .join(", ")} WHERE id = :id`,
      {
        replacements: { ...changes, id },
        type: QueryTypes.UPDATE,
      },
    );

    return await readDiscount(id);
  } catch (error) {
    if (isDuplicateCode(error)) {
      throwError(409, `The code ${body.code} is already in use`);
    }
    throw error;
  }
};

const deleteDiscount = async (id) => {
  const existing = await readDiscount(id);
  if (!existing) throwError(404, "Discount not found");

  await sequelize.query(`DELETE FROM Discounts WHERE id = :id`, {
    replacements: { id },
    type: QueryTypes.DELETE,
  });
};

const validateDiscount = async (couponCode, itemsOrTotal, explicitCartTotal = null) => {
  let cartTotal;
  if (explicitCartTotal !== null && explicitCartTotal !== undefined && !Number.isNaN(Number(explicitCartTotal))) {
    cartTotal = Number(explicitCartTotal);
  } else if (Array.isArray(itemsOrTotal)) {
    if (itemsOrTotal.length === 0) {
      throwError(400, "Cart is empty");
    }
    const variantIds = itemsOrTotal.map((item) => item.variantId);
    const rows = await sequelize.query(
      `SELECT v.id AS id, p.price AS price
       FROM ProductVariants v
       JOIN Products p ON p.id = v.productId
       WHERE v.id IN (:ids)`,
      {
        replacements: { ids: variantIds },
        type: QueryTypes.SELECT,
      },
    );
    const priceMap = new Map(rows.map((r) => [r.id, Number(r.price)]));
    cartTotal = 0;
    for (const item of itemsOrTotal) {
      const price = priceMap.get(item.variantId);
      if (price === undefined) {
        throwError(400, "One of the items in your cart is invalid");
      }
      cartTotal += price * item.quantity;
    }
  } else {
    cartTotal = Number(itemsOrTotal);
  }
  const automaticRows = await sequelize.query(
    `SELECT ${DISCOUNT_COLUMNS} FROM Discounts
     WHERE type = 'automatic' AND ${ELIGIBLE_COND}
     ORDER BY value DESC`,
    { replacements: { cartTotal }, type: QueryTypes.SELECT },
  );

  const couponRows = couponCode
    ? await sequelize.query(
        `SELECT ${DISCOUNT_COLUMNS} FROM Discounts
         WHERE type = 'coupon' AND UPPER(code) = UPPER(:code)
           AND ${ELIGIBLE_COND}`,
        {
          replacements: { code: couponCode, cartTotal },
          type: QueryTypes.SELECT,
        },
      )
    : [];

  if (couponCode && couponRows.length === 0) {
    throwError(404, "Coupon is invalid");
  }

  const bestAutomatic =
    automaticRows
      .map((d) => ({
        discount: shape(d),
        amount: calculateSaving(shape(d), cartTotal),
      }))
      .sort((a, b) => b.amount - a.amount)[0] ?? null;

  const couponRow = couponRows[0] ? shape(couponRows[0]) : null;
  const couponAmount = couponRow ? calculateSaving(couponRow, cartTotal) : 0;
  let winner = null;
  let winnerAmount = 0;

  if (couponRow && couponAmount >= (bestAutomatic?.amount ?? 0)) {
    winner = couponRow;
    winnerAmount = couponAmount;
  } else if (bestAutomatic && bestAutomatic.amount > 0) {
    winner = bestAutomatic.discount;
    winnerAmount = bestAutomatic.amount;
  }

  if (!winner) {
    return null;
  }

  const discountedTotal = Math.round((cartTotal - winnerAmount) * 100) / 100;

  return {
    discount: {
      ...winner,
      discountAmount: winnerAmount,
      discountedTotal,
    },
    couponApplied: couponRow ? true : false,
    couponCode: couponRow ? couponRow.code : null,
    couponName: couponRow ? couponRow.name : null,
  };
};

const getAutomaticDiscount = async (cartTotal = null) => {
  const rows = await sequelize.query(
    `SELECT ${DISCOUNT_COLUMNS} FROM Discounts
     WHERE type = 'automatic' 
       AND isActive = 1
       AND (startAt IS NULL OR startAt <= NOW())
       AND (endAt IS NULL OR endAt >= NOW())
       AND (usageLimit IS NULL OR usageCount < usageLimit)
     ORDER BY value DESC`,
    { type: QueryTypes.SELECT },
  );

  if (!rows || rows.length === 0) {
    return null;
  }

  // If no cartTotal provided (e.g. for banner display), return minimal trimmed response
  if (cartTotal === null || cartTotal === undefined || Number.isNaN(Number(cartTotal))) {
    const raw = shape(rows[0]);
    return {
      discount: {
        name: raw.name,
        valueType: raw.valueType,
        value: raw.value,
        minOrderAmount: raw.minOrderAmount,
        startAt: raw.startAt,
        endAt: raw.endAt,
      },
    };
  }

  // If cartTotal is provided (e.g. for cart/checkout math), calculate savings
  const numTotal = Number(cartTotal);
  const eligibleRows = rows.filter((d) => {
    const minOrder = d.minOrderAmount === null ? null : Number(d.minOrderAmount);
    return minOrder === null || numTotal >= minOrder;
  });

  if (eligibleRows.length === 0) {
    return null;
  }

  const discounts = eligibleRows.map((d) => {
    const discount = shape(d);
    const amount = calculateSaving(discount, numTotal);
    return { discount, amount };
  });

  discounts.sort((a, b) => b.amount - a.amount);
  const best = discounts[0];

  if (!best || best.amount <= 0) {
    return null;
  }

  return {
    discount: {
      ...best.discount,
      discountAmount: best.amount,
      discountedTotal: Math.round((numTotal - best.amount) * 100) / 100,
    },
  };
};

const getDiscountSummary = async () => {
  const [[counts], [impact]] = await Promise.all([
    sequelize.query(
      `SELECT
         COUNT(*) AS totalDiscounts,
         SUM(CASE WHEN isActive = 1 THEN 1 ELSE 0 END) AS activeDiscounts,
         COALESCE(SUM(usageCount), 0) AS usageCount
       FROM Discounts`,
      { type: QueryTypes.SELECT },
    ),
    sequelize.query(
      `SELECT COALESCE(SUM(discountAmount), 0) AS revenueImpact
       FROM Orders
       WHERE status != 'cancelled'`,
      { type: QueryTypes.SELECT },
    ),
  ]);

  return {
    activeDiscounts: Number(counts.activeDiscounts),
    totalDiscounts: Number(counts.totalDiscounts),
    usageCount: Number(counts.usageCount),
    revenueImpact: Number(impact.revenueImpact),
  };
};

export {
  calculateSaving,
  isDiscountEligible,
  getDiscounts,
  readDiscount,
  createDiscount,
  updateDiscount,
  deleteDiscount,
  validateDiscount,
  getAutomaticDiscount,
  getDiscountSummary,
};
