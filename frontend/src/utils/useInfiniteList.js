/**
 * Generic infinite-scroll hook: accumulates pages of items fetched by
 * a cursor-based fetch function, with filter/reset support.
 */

import { useCallback, useEffect, useRef, useState } from "react";

const useInfiniteList = (fetchFn, { limit, filters = {} } = {}) => {
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(0);
  const [done, setDone] = useState(false);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const activeRef = useRef(true);
  const loadingRef = useRef(false);
  const doneRef = useRef(false);
  doneRef.current = done;

  const loadMore = useCallback(async () => {
    if (loadingRef.current || doneRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    activeRef.current = true;
    try {
      const res = await fetchFn({
        pagination: { cursor, limit },
        cursor,
        limit,
        ...filters,
      });
      if (!activeRef.current) return;
      const newRows = res.data || [];
      setItems((prev) => {
        const existingIds = new Set(prev.map((i) => i.id));
        const uniqueNew = newRows.filter((i) => !existingIds.has(i.id));
        return [...prev, ...uniqueNew];
      });
      const nextCursor = res.pagination?.nextCursor ?? res.nextCursor;
      const resTotal = res.pagination?.total ?? res.total ?? 0;
      setTotal(resTotal);
      if (nextCursor === null || newRows.length === 0) {
        setDone(true);
        doneRef.current = true;
      } else {
        setCursor(nextCursor);
      }
      setError("");
    } catch (err) {
      if (!activeRef.current) return;
      setError(err.message || "Something went wrong.");
    } finally {
      loadingRef.current = false;
      if (activeRef.current) setLoading(false);
    }
  }, [fetchFn, cursor, limit, filters]);

  const reset = useCallback(() => {
    activeRef.current = false;
    loadingRef.current = false;
    doneRef.current = false;
    setItems([]);
    setCursor(0);
    setDone(false);
    setTotal(0);
    setError("");
    setLoading(false);
  }, []);

  const hasMore = !done;

  return { items, total, loading, error, hasMore, loadMore, reset };
};

export default useInfiniteList;
