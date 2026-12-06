export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    console.error("[Server Error]", err);
  }

  res.status(statusCode).json({
    success: false,
    message:
      err.message || "An unexpected server error occurred. Please try again later.",
  });
}
