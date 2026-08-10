/**
 * Shared cursor-pagination helper. Services query limit+1 rows; this function
 * slices to limit and derives nextCursor from the last returned row's id.
 */

const buildPage = (rows, limit, extra = {}) => {
  const hasMore = rows.length > limit;
  const data = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor = hasMore ? data[data.length - 1].id : null;
  return {
    data,
    ...extra,
    pagination: {
      nextCursor,
      limit: data.length,
    },
  };
};

export { buildPage };
