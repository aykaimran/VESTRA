/**
 * Turns the relative image paths held in the database into absolute URLs the
 * browser can fetch.
 */

import config from "../config/config.js";

export function toAbsoluteImageUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path; //check if path is already absolute or not

  return `${config.server.publicUrl}${path.startsWith("/") ? "" : "/"}${path}`;
}

export default toAbsoluteImageUrl;
