import { HttpError } from "../middleware/errorHandler.js";

const fields = new Set(["nombre", "description", "precio", "stock", "activo"]);
const maxInt = 2147483647;

export function validarId(value) {
  if (!/^[1-9]\d*$/.test(value) || Number(value) > maxInt) {
    throw new HttpError(400, "El id debe ser un entero positivo válido.");
  }
  return Number(value);
}

export function validarProducto(body, partial = false) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(
      400,
      "Envía un objeto JSON con los datos del producto.",
    );
  }
  if (Object.keys(body).some((key) => !fields.has(key))) {
    throw new HttpError(
      400,
      "Solo se permiten nombre, description, precio, stock y activo.",
    );
  }
  if (
    !partial &&
    (!Object.hasOwn(body, "nombre") || !Object.hasOwn(body, "precio"))
  ) {
    throw new HttpError(400, "nombre y precio son obligatorios.");
  }
  if (Object.keys(body).length === 0) {
    throw new HttpError(400, "Envía al menos un campo para actualizar.");
  }

  const data = {};
  if (Object.hasOwn(body, "nombre")) {
    if (typeof body.nombre !== "string" || !body.nombre.trim()) {
      throw new HttpError(400, "nombre debe ser un texto no vacío.");
    }
    data.nombre = body.nombre.trim();
  }
  if (Object.hasOwn(body, "description")) {
    if (body.description !== null && typeof body.description !== "string") {
      throw new HttpError(400, "description debe ser texto o null.");
    }
    data.description = body.description;
  }
  if (Object.hasOwn(body, "precio")) {
    if (
      !["string", "number"].includes(typeof body.precio) ||
      !/^\d{1,8}(\.\d{1,2})?$/.test(String(body.precio))
    ) {
      throw new HttpError(
        400,
        "precio debe estar entre 0 y 99999999.99, con hasta dos decimales.",
      );
    }
    data.precio = String(body.precio);
  }
  if (Object.hasOwn(body, "stock")) {
    if (
      !Number.isInteger(body.stock) ||
      body.stock < 0 ||
      body.stock > maxInt
    ) {
      throw new HttpError(
        400,
        "stock debe ser un entero entre 0 y 2147483647.",
      );
    }
    data.stock = body.stock;
  }
  if (Object.hasOwn(body, "activo")) {
    if (typeof body.activo !== "boolean") {
      throw new HttpError(400, "activo debe ser true o false.");
    }
    data.activo = body.activo;
  }
  return data;
}
