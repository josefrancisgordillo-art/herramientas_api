import { afterAll, beforeAll, beforeEach, expect, mock, test } from "bun:test";
import { createApp } from "../src/app.js";

const producto = {
  id: 1,
  nombre: "Martillo",
  description: null,
  precio: "12.5",
  stock: 3,
  activo: true,
};

const prisma = { producto: {}, $queryRaw: mock() };
let server;
let url;

beforeAll(async () => {
  const app = createApp(prisma);
  await new Promise((resolve, reject) => {
    server = app.listen(0, "127.0.0.1", resolve);
    server.once("error", reject);
  });
  url = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(() => {
  prisma.producto = {
    findMany: mock(async () => [producto]),
    findUnique: mock(async () => producto),
    create: mock(async () => producto),
    update: mock(async () => producto),
    delete: mock(async () => producto),
  };
  prisma.$queryRaw = mock(async () => [{ "?column?": 1 }]);
});

afterAll(async () => {
  if (!server) return;
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

function request(path, method = "GET", body) {
  return fetch(`${url}${path}`, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

test("la raíz responde sin consultar la base de datos", async () => {
  const response = await request("/");
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    message: "API EJECUTANDO CORRECTAMENTE",
  });
  expect(prisma.$queryRaw).not.toHaveBeenCalled();
});

test("health comprueba PostgreSQL", async () => {
  const response = await request("/health");
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    status: "ok",
    database: "connected",
  });
  expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
});

test("health devuelve 503 cuando PostgreSQL falla", async () => {
  prisma.$queryRaw = mock(async () => {
    throw new Error("detalle privado");
  });
  const response = await request("/health");
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({
    error: "No se pudo conectar a PostgreSQL.",
  });
});

test("lista productos", async () => {
  const response = await request("/api/productos");
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual([producto]);
  expect(prisma.producto.findMany).toHaveBeenCalledWith({
    orderBy: { id: "asc" },
  });
});

test("obtiene un producto usando un id numérico", async () => {
  const response = await request("/api/productos/1");
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(producto);
  expect(prisma.producto.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
});

test("devuelve 404 si no existe el producto", async () => {
  prisma.producto.findUnique = mock(async () => null);
  const response = await request("/api/productos/99");
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: "Producto no encontrado." });
});

test.each(["0", "-1", "abc", "1.5", "2147483648", "1e2"])(
  "rechaza el id %s",
  async (id) => {
    const response = await request(`/api/productos/${id}`);
    expect(response.status).toBe(400);
    expect(prisma.producto.findUnique).not.toHaveBeenCalled();
  },
);

test("crea productos y conserva los valores predeterminados del modelo", async () => {
  const response = await request("/api/productos", "POST", {
    nombre: " Martillo ",
    precio: 12.5,
  });
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual(producto);
  expect(prisma.producto.create).toHaveBeenCalledWith({
    data: { nombre: "Martillo", precio: "12.5" },
  });
});

test("acepta valores cero, false, null y el límite de precio", async () => {
  const data = {
    nombre: "Martillo",
    precio: "99999999.99",
    stock: 0,
    activo: false,
    description: null,
  };
  const response = await request("/api/productos", "POST", data);
  expect(response.status).toBe(201);
  expect(prisma.producto.create).toHaveBeenCalledWith({ data });
});

test.each(
  [
    {},
    [],
    null,
    { nombre: "Martillo" },
    { nombre: " ", precio: 1 },
    { nombre: "Martillo", precio: -1 },
    { nombre: "Martillo", precio: "1.001" },
    { nombre: "Martillo", precio: "100000000" },
    { nombre: "Martillo", precio: true },
    { nombre: "Martillo", precio: 1, stock: -1 },
    { nombre: "Martillo", precio: 1, stock: 0.5 },
    { nombre: "Martillo", precio: 1, stock: 2147483648 },
    { nombre: "Martillo", precio: 1, activo: "false" },
    { nombre: "Martillo", precio: 1, description: 123 },
    { nombre: "Martillo", precio: 1, id: 5 },
  ].map((body) => [body]),
)("rechaza datos inválidos: %j", async (body) => {
  const response = await request("/api/productos", "POST", body);
  expect(response.status).toBe(400);
  expect(prisma.producto.create).not.toHaveBeenCalled();
});

test("PUT exige nombre y precio", async () => {
  const response = await request("/api/productos/1", "PUT", { stock: 5 });
  expect(response.status).toBe(400);
  expect(prisma.producto.update).not.toHaveBeenCalled();
});

test("PUT actualiza los datos del producto", async () => {
  const data = { nombre: "Taladro", precio: "25.99", stock: 8 };
  const response = await request("/api/productos/1", "PUT", data);
  expect(response.status).toBe(200);
  expect(prisma.producto.update).toHaveBeenCalledWith({
    where: { id: 1 },
    data,
  });
});

test("PATCH permite cambiar solo un campo", async () => {
  const response = await request("/api/productos/1", "PATCH", {
    activo: false,
  });
  expect(response.status).toBe(200);
  expect(prisma.producto.update).toHaveBeenCalledWith({
    where: { id: 1 },
    data: { activo: false },
  });
});

test("PATCH rechaza un cuerpo vacío", async () => {
  const response = await request("/api/productos/1", "PATCH", {});
  expect(response.status).toBe(400);
  expect(prisma.producto.update).not.toHaveBeenCalled();
});

test("elimina un producto y devuelve 204 sin cuerpo", async () => {
  const response = await request("/api/productos/1", "DELETE");
  expect(response.status).toBe(204);
  expect(await response.text()).toBe("");
  expect(prisma.producto.delete).toHaveBeenCalledWith({ where: { id: 1 } });
});

test.each(["PUT", "PATCH", "DELETE"])(
  "%s devuelve 404 cuando Prisma no encuentra el producto",
  async (method) => {
    const missing = async () => {
      throw Object.assign(new Error("missing"), { code: "P2025" });
    };
    prisma.producto.update = mock(missing);
    prisma.producto.delete = mock(missing);
    const response = await request(
      "/api/productos/99",
      method,
      method === "DELETE" ? undefined : { nombre: "Martillo", precio: 1 },
    );
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Producto no encontrado." });
  },
);

test("informa cuando faltan migraciones", async () => {
  prisma.producto.findMany = mock(async () => {
    throw Object.assign(new Error("missing table"), { code: "P2021" });
  });
  const response = await request("/api/productos");
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({
    error: "La base de datos necesita las migraciones del proyecto.",
  });
});

test("responde con JSON ante un cuerpo JSON mal formado", async () => {
  const response = await fetch(`${url}/api/productos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: '{"nombre":',
  });
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({
    error: "El cuerpo debe contener JSON válido.",
  });
});

test("responde 404 en rutas desconocidas", async () => {
  const response = await request("/no-existe");
  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({ error: "Ruta no encontrada." });
});
