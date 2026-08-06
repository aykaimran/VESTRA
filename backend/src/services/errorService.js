/**
 * Error helper service to construct and throw custom status-coded errors
 * for API controllers to catch and map to HTTP responses.
 */

export function throwError(status, message) {
  //used by service
  const error = new Error(message);
  error.status = status;
  throw error;
}

export function handleError(res, error, context = "") {
  //used by controller
  if (error.status) {
    return res.status(error.status).json({ message: error.message });
  }
  console.error(`${context} error:`, error);
  return res.status(500).json({ message: "Internal server error" });
}
