import { QueryTypes } from "sequelize";
import sequelize from "../config/db.js";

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

const fail = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const isDuplicateCode = (error) =>
  error?.original?.code === "ER_DUP_ENTRY" ||
  error?.parent?.code === "ER_DUP_ENTRY";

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

export const getDiscounts = async () => {
  const [rows, [totals]] = await Promise.all([
    sequelize.query(LIST_SQL, { type: QueryTypes.SELECT }),
    sequelize.query(IMPACT_SQL, { type: QueryTypes.SELECT }),
  ]);

  const discounts = rows.map(shape);

  return {
    discounts,
    summary: {
      redemptions: discounts.reduce((sum, d) => sum + d.usageCount, 0),
      impact: Number(totals.impact),
    },
  };
};

export const readDiscount = async (id) => {
  const [row] = await sequelize.query(ONE_SQL, {
    replacements: { id },
    type: QueryTypes.SELECT,
  });
  return row ? shape(row) : null;
};

export const createDiscount = async (body) => {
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
      throw fail(409, `The code ${body.code} is already in use`);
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

export const updateDiscount = async (id, body) => {
  const existing = await readDiscount(id);
  if (!existing) throw fail(404, "Discount not found");

  const merged = { ...existing, ...body };

  if (merged.valueType === "percentage" && Number(merged.value) > 100) {
    throw fail(400, "A percentage discount cannot be more than 100%");
  }

  if (merged.type === "coupon" && !merged.code) {
    throw fail(400, "A coupon needs a code");
  }

  const changes = { ...body };
  if (changes.type === "automatic") changes.code = null;

  const fields = Object.keys(changes).filter((key) => key in COLUMN_OF);
  if (fields.length === 0) {
    throw fail(400, "Send at least one field to change");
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
      throw fail(409, `The code ${body.code} is already in use`);
    }
    throw error;
  }
};

export const deleteDiscount = async (id) => {
  const existing = await readDiscount(id);
  if (!existing) throw fail(404, "Discount not found");

  await sequelize.query(`DELETE FROM Discounts WHERE id = :id`, {
    replacements: { id },
    type: QueryTypes.DELETE,
  });
};

export const validateDiscount = async (couponCode, cartTotal) => {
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
    throw fail(404, "Coupon is invalid");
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

export const getAutomaticDiscount = async (cartTotal) => {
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

  const discounts = rows.map((d) => {
    const discount = shape(d);
    const amount = calculateSaving(discount, cartTotal);
    return { discount, amount };
  });

  discounts.sort((a, b) => b.amount - a.amount);
  const best = discounts[0];

  return {
    discount: {
      ...best.discount,
      discountAmount: best.amount,
      discountedTotal: Math.round((cartTotal - best.amount) * 100) / 100,
    },
  };
};
