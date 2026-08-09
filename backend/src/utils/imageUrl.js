/**
 * Turns the relative image paths held in the database into absolute URLs the
 * browser can fetch under the /api prefix.
 */

import config from "../config/config.js";
import { API_PREFIX } from "../constants/index.js";

export function toAbsoluteImageUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;

  let cleanPath = path.trim();
  const apiPrefix = API_PREFIX;
  const staticPrefix = `${apiPrefix}/clothes`;

  if (!cleanPath.startsWith(apiPrefix)) {
    const raw = cleanPath
      .replace(/^\/?(api\/)?clothes\//i, "")
      .replace(/^\//, "");
    cleanPath = `${staticPrefix}/${raw}`;
  }

  return `${config.server.publicUrl}${cleanPath.startsWith("/") ? "" : "/"}${cleanPath}`;
}

export default toAbsoluteImageUrl;
