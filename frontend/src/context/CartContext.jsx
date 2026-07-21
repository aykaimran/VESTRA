/**
 * The shopping cart, held in the browser via localStorage.
 * A cart line is a VARIANT, not a product, and stores a snapshot of its name,
 * price and image — checkout must re-read price and stock from the database.
 */

import { createContext, useContext, useEffect, useState } from "react";

import { STORAGE_KEYS } from "../config";

const CartContext = createContext(null);
const STORAGE_KEY = STORAGE_KEYS.cart;

const isValidLine = (line) =>
  Boolean(line) &&
  Number.isInteger(line.variantId) && //check if its valid int or not
  Number.isInteger(line.productId) &&
  typeof line.name === "string" && //check if its valid string or not
  Number.isFinite(line.price) &&
  Number.isInteger(line.quantity) &&
  line.quantity > 0;

function readStoredCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isValidLine) : [];
  } catch {
    return [];
  }
}
const clampQuantity = (quantity, stock) =>
  Math.max(1, Math.min(quantity, stock));

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredCart);

  useEffect(() => {
    if (items.length > 0)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    else localStorage.removeItem(STORAGE_KEY);
  }, [items]);

  const addItem = (product, variant, quantity = 1) => {
    if (!product || !variant || variant.stock <= 0) return;
    setItems((prev) => {
      const existing = prev.find((line) => line.variantId === variant.id);

      if (existing) {
        return prev.map((line) =>
          line.variantId === variant.id
            ? {
                ...line,
                quantity: clampQuantity(
                  line.quantity + quantity,
                  variant.stock,
                ),
              }
            : line,
        );
      }
      return [
        ...prev,
        {
          variantId: variant.id,
          productId: product.id,
          name: product.name,
          price: product.price,
          image: variant.images?.[0] ?? null,
          colour: variant.colour,
          size: variant.size,
          stock: variant.stock,
          quantity: clampQuantity(quantity, variant.stock),
        },
      ];
    });
  };

  const setQuantity = (variantId, quantity) => {
    setItems((prev) => {
      if (quantity <= 0)
        return prev.filter((line) => line.variantId !== variantId); //if quantity is less, remove the line from the cart
      return prev.map((line) =>
        line.variantId === variantId
          ? { ...line, quantity: clampQuantity(quantity, line.stock) }
          : line,
      );
    });
  };

  const removeItem = (variantId) =>
    setItems((prev) => prev.filter((line) => line.variantId !== variantId));
  const clear = () => setItems([]);
  const count = items.reduce((total, line) => total + line.quantity, 0);
  const subtotal = items.reduce(
    (total, line) => total + line.price * line.quantity,
    0,
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        setQuantity,
        removeItem,
        clear,
        count,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
