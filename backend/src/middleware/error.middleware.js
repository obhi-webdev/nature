export const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const candidate = Number(
    err.statusCode || err.status || 500
  );

  const statusCode =
    Number.isInteger(candidate) &&
    candidate >= 400 &&
    candidate <= 599
      ? candidate
      : 500;

  // Avoid logging request bodies, cookies, tokens,
  // database errors or third-party credentials.
  if (statusCode >= 500) {
    console.error("[API ERROR]", {
      status: statusCode,
    });
  }

  res.set("Cache-Control", "no-store");

  res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? "Internal server error"
        : err.type === "entity.parse.failed"
          ? "Invalid JSON request"
          : err.type === "entity.too.large"
            ? "Request body too large"
            : err.statusCode && typeof err.message === "string"
              ? err.message.slice(0, 300)
              : "Request could not be completed",
  });
};
