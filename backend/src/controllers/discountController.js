/**
 * Admin discount controllers: coupon codes and automatic sales.
 * Also exports `validateDiscount` for the public /api/discounts/validate route.
 */

import { QueryTypes } from "sequelize";

import sequelize from "../config/db.js";

const DISCOUNT_COLUMNS = `
  Id AS id, name, description, type, code,
  value_type AS valueType, value,
  min_order_amount AS minOrderAmount,
  usage_limit AS usageLimit, usage_count AS usageCount,
  start_at AS startAt, end_at AS endAt,
  is_active AS isActive, createdAt, updatedAt
`;

const LIST_SQL = `SELECT ${DISCOUNT_COLUMNS} FROM Discounts ORDER BY Id DESC`;

const ONE_SQL = `SELECT ${DISCOUNT_COLUMNS} FROM Discounts WHERE Id = :id`;
const IMPACT_SQL = `
  SELECT COALESCE(SUM(DiscountAmount), 0) AS impact FROM Orders WHERE Status != 'cancelled'
`;

const shape = (row) => ({
  ...row,
  value: Number(row.value),
  minOrderAmount: row.minOrderAmount === null ? null : Number(row.minOrderAmount),
  isActive: Boolean(row.isActive),
});

export const getDiscounts = async (req, res) => {
  try {
    const [rows, [totals]] = await Promise.all([
      sequelize.query(LIST_SQL, { type: QueryTypes.SELECT }),
      sequelize.query(IMPACT_SQL, { type: QueryTypes.SELECT }),
    ]);

    const discounts = rows.map(shape);

    res.json({
      discounts,
      summary: {
        redemptions: discounts.reduce((sum, d) => sum + d.usageCount, 0),
        impact: Number(totals.impact),
      },
    });
  } catch (error) {
    console.error("Fetch discounts error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const readBack = async (id) => {
  const [row] = await sequelize.query(ONE_SQL, {
    replacements: { id },
    type: QueryTypes.SELECT,
  });
  return row ? shape(row) : null;
};

const isDuplicateCode = (error) =>
  error?.original?.code === "ER_DUP_ENTRY" ||
  error?.parent?.code === "ER_DUP_ENTRY";

export const createDiscount = async (req, res) => {
  const body = req.body;

  try {
    const [id] = await sequelize.query(
      `INSERT INTO Discounts
         (name, description, type, code, value_type, value,
          min_order_amount, usage_limit, start_at, end_at, is_active)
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

    res.status(201).json({
      message: "Discount created",
      discount: await readBack(id),
    });
  } catch (error) {
    if (isDuplicateCode(error)) {
      return res
        .status(409)
        .json({ message: `The code ${body.code} is already in use` });
    }
    console.error("Create discount error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const COLUMN_OF = {
  name: "name",
  description: "description",
  type: "type",
  code: "code",
  valueType: "value_type",
  value: "value",
  minOrderAmount: "min_order_amount",
  usageLimit: "usage_limit",
  startAt: "start_at",
  endAt: "end_at",
  isActive: "is_active",
};

export const updateDiscount = async (req, res) => {
  const { id } = req.params;

  try {
    const existing = await readBack(id);
    if (!existing)
      return res.status(404).json({ message: "Discount not found" });

    const merged = { ...existing, ...req.body };

    if (merged.valueType === "percentage" && Number(merged.value) > 100) {
      return res
        .status(400)
        .json({ message: "A percentage discount cannot be more than 100%" });
    }

    if (merged.type === "coupon" && !merged.code) {
      return res.status(400).json({ message: "A coupon needs a code" });
    }

    const changes = { ...req.body };
    if (changes.type === "automatic") changes.code = null;

    const fields = Object.keys(changes).filter((key) => key in COLUMN_OF);
    if (fields.length === 0)
      return res.status(400).json({ message: "Send at least one field to change" });

    await sequelize.query(
      `UPDATE Discounts SET ${fields
        .map((key) => `${COLUMN_OF[key]} = :${key}`)
        .join(", ")} WHERE Id = :id`,
      {
        replacements: { ...changes, id },
        type: QueryTypes.UPDATE,
      },
    );

    res.json({ message: "Discount updated", discount: await readBack(id) });
  } catch (error) {
    if (isDuplicateCode(error)) {
      return res
        .status(409)
        .json({ message: `The code ${req.body.code} is already in use` });
    }
    console.error("Update discount error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteDiscount = async (req, res) => {
  const { id } = req.params;

  try {
    if (!(await readBack(id)))
      return res.status(404).json({ message: "Discount not found" });
    await sequelize.query(`DELETE FROM Discounts WHERE Id = :id`, {
      replacements: { id },
      type: QueryTypes.DELETE,
    });

    res.json({ message: "Discount deleted" });
  } catch (error) {
    console.error("Delete discount error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const ACTIVE_WINDOW = `
  is_active = 1
  AND (start_at IS NULL OR start_at <= NOW())
  AND (end_at   IS NULL OR end_at   >= NOW())
  AND (usage_limit IS NULL OR usage_count < usage_limit)
`;

const ELIGIBLE_COND = `${ACTIVE_WINDOW}
  AND (min_order_amount IS NULL OR min_order_amount <= :cartTotal)
`;

const saving = (discount, cartTotal) => {
  if (discount.valueType === "percentage") {
    return Math.round((cartTotal * Number(discount.value)) / 100 * 100) / 100;
  }
  return Math.min(Number(discount.value), cartTotal);
};


export const validateDiscount = async (req, res) => {
  const { couponCode, cartTotal } = req.body;

  try {
    const automaticQuery = sequelize.query(
      `SELECT ${DISCOUNT_COLUMNS} FROM Discounts
       WHERE type = 'automatic' AND ${ELIGIBLE_COND}
       ORDER BY value DESC`,
      { replacements: { cartTotal }, type: QueryTypes.SELECT },
    );

    const couponQuery = couponCode
      ? sequelize.query(
          `SELECT ${DISCOUNT_COLUMNS} FROM Discounts
           WHERE type = 'coupon' AND UPPER(code) = UPPER(:code)
             AND ${ELIGIBLE_COND}`,
          { replacements: { code: couponCode, cartTotal }, type: QueryTypes.SELECT },
        )
      : Promise.resolve([]);

    const [automaticRows, couponRows] = await Promise.all([
      automaticQuery,
      couponQuery,
    ]);

    if (couponCode && couponRows.length === 0) {
      return res
        .status(404)
        .json({ message: "Coupon is invalid, expired, or does not meet the minimum order amount", discount: null });
    }

    const bestAutomatic = automaticRows
      .map((d) => ({ discount: shape(d), amount: saving(shape(d), cartTotal) }))
      .sort((a, b) => b.amount - a.amount)[0] ?? null;

    const couponRow = couponRows[0] ? shape(couponRows[0]) : null;
    const couponAmount = couponRow ? saving(couponRow, cartTotal) : 0;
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
      return res.json({ discount: null });
    }

    const discountedTotal =
      Math.round((cartTotal - winnerAmount) * 100) / 100;

    res.json({
      discount: {
        ...winner,
        discountAmount: winnerAmount,
        discountedTotal,
      },
      couponApplied: couponRow ? true : false,
      couponCode: couponRow ? couponRow.code : null,
      couponName: couponRow ? couponRow.name : null,
    });
  } catch (error) {
    console.error("Validate discount error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};


export const getAutomaticDiscount = async (req, res) => {
  const cartTotal = Number(req.query.cartTotal) || 0;

  try {
    const rows = await sequelize.query(
      `SELECT ${DISCOUNT_COLUMNS} FROM Discounts
       WHERE type = 'automatic' 
         AND is_active = 1
         AND (start_at IS NULL OR start_at <= NOW())
         AND (end_at IS NULL OR end_at >= NOW())
         AND (usage_limit IS NULL OR usage_count < usage_limit)
       ORDER BY value DESC`,
      { type: QueryTypes.SELECT }
    );

    if (!rows || rows.length === 0) {
      return res.json({ discount: null });
    }

    const discounts = rows.map((d) => {
      const discount = shape(d);
      const amount = saving(discount, cartTotal);
      return { discount, amount };
    });

    discounts.sort((a, b) => b.amount - a.amount);
    const best = discounts[0];

    res.json({
      discount: {
        ...best.discount,
        discountAmount: best.amount,
        discountedTotal: Math.round((cartTotal - best.amount) * 100) / 100,
      },
    });
  } catch (error) {
    console.error("Get automatic discount error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};