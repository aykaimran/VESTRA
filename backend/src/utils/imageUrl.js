/**
 * Turns the relative image paths held in the database into absolute URLs the
 * browser can fetch.
 */

import config from "../config/config.js";

export function toAbsoluteImageUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path; //check if path is already absolute or not

  let cleanPath = path;
  if (!/^\/?clothes\//i.test(cleanPath)) {
    cleanPath = `/clothes/${cleanPath.startsWith("/") ? cleanPath.slice(1) : cleanPath}`;
  }

  return `${config.server.publicUrl}${cleanPath.startsWith("/") ? "" : "/"}${cleanPath}`;
}

export default toAbsoluteImageUrl;
