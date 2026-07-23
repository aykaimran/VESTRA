/**
 * Keeps a search box or filter in the URL instead of in component state, so a
 * filtered admin screen can be reloaded, bookmarked or pasted to someone else
 * and still show the same rows.
 */

import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

export function useQueryState(key, fallback = "") {
  const [params, setParams] = useSearchParams();

  const value = params.get(key) ?? fallback;

  const setValue = useCallback(
    (next) => {
      setParams(
        (prev) => {
          const updated = new URLSearchParams(prev);
          updated.set(key, next);

          return updated;
        },
        { replace: true },
      );
    },
    [key, fallback, setParams],
  );

  return [value, setValue];
}

export function useClearQueryKey() {
  const [, setParams] = useSearchParams();

  return useCallback(
    (key) => {
      setParams(
        (prev) => {
          const updated = new URLSearchParams(prev);
          updated.delete(key);
          return updated;
        },
        { replace: true },
      );
    },
    [setParams],
  );
}
