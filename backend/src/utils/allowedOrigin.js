export function getAllowedOrigins() {
  const configured = process.env.FRONTEND_URL ||
    "http://localhost:5173";

  if (process.env.NODE_ENV === "production") {
    const productionOrigin = new URL(configured);

    if (
      productionOrigin.protocol !== "https:" ||
      productionOrigin.origin !== configured
    ) {
      throw new Error(
        "Production FRONTEND_URL must be an exact HTTPS origin"
      );
    }

    return [productionOrigin.origin];
  }

  return [...new Set([
    configured,
    "http://localhost:5173",
    "http://localhost:5002",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5002",
  ])];
}

export function isAllowedOrigin(origin) {
  return typeof origin === "string" &&
    getAllowedOrigins().includes(origin);
}
