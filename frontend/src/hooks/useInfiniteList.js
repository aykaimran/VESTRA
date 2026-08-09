/**
 * Generic infinite-scroll hook: accumulates pages of items fetched by
 * a cursor-based fetch function, with filter/reset support.
 */

import { useCallback, useEffect, useRef, useState } from "react";

const useInfiniteList = (fetchFn, { limit, filters = {} } = {}) => {
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [done, setDone] = useState(false);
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
      const paginationParams = { limit };
      if (cursor !== null && cursor !== undefined) {
        paginationParams.cursor = cursor;
      }
      const res = await fetchFn({
        pagination: paginationParams,
        ...filters,
      });
      if (!activeRef.current) return;
      const newRows = res.data || [];
      setItems((prev) => {
        const existingIds = new Set(prev.map((i) => i.id));
        const uniqueNew = newRows.filter((i) => !existingIds.has(i.id));
        return [...prev, ...uniqueNew];
      });
      const nextCursor = res.pagination?.nextCursor;
      if (nextCursor === null || nextCursor === undefined || newRows.length === 0) {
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
    setCursor(null);
    setDone(false);
    setError("");
    setLoading(false);
  }, []);

  const hasMore = !done;

  return { items, loading, error, hasMore, loadMore, reset };
};

export default useInfiniteList;
