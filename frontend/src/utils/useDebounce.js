/**
 * Custom hook to debounce rapid value changes (e.g. text input in search bars).
 * Uses SEARCH_DEBOUNCE_MS from config as the default delay.
 */

import { useEffect, useState } from "react";
import { SEARCH_DEBOUNCE_MS } from "../config";

export function useDebounce(value, delay = SEARCH_DEBOUNCE_MS) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
