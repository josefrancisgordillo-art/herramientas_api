export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }
  if (error.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ error: "El cuerpo debe contener JSON válido." });
  }
  if (error.type === "entity.too.large") {
    return res
      .status(413)
      .json({ error: "El cuerpo de la solicitud es demasiado grande." });
  }
  if (error.code === "P2025") {
    return res.status(404).json({ error: "Producto no encontrado." });
  }
  if (error.code === "P2002" || error.code === "P2003") {
    return res
      .status(409)
      .json({
        error: "La operación entra en conflicto con los datos existentes.",
      });
  }
  if (error.code === "P2021" || error.code === "P2022") {
    return res
      .status(503)
      .json({
        error: "La base de datos necesita las migraciones del proyecto.",
      });
  }
  if (
    ["P1000", "P1001", "P1002", "P1010", "P1017", "P2024"].includes(
      error.code,
    ) ||
    error.name === "PrismaClientInitializationError"
  ) {
    return res
      .status(503)
      .json({ error: "La base de datos no está disponible." });
  }
  console.error("Error interno:", error.code || error.name);
  return res.status(500).json({ error: "Error interno del servidor." });
}
