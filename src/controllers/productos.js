import { HttpError } from "../middleware/errorHandler.js";
import { validarId, validarProducto } from "../validators/producto.js";

export function createProductoController(prisma) {
  return {
    listar: async (req, res) => {
      const productos = await prisma.producto.findMany({
        orderBy: { id: "asc" },
      });
      res.json(productos);
    },
    obtener: async (req, res) => {
      const id = validarId(req.params.id);
      const producto = await prisma.producto.findUnique({ where: { id } });
      if (!producto) throw new HttpError(404, "Producto no encontrado.");
      res.json(producto);
    },
    crear: async (req, res) => {
      const data = validarProducto(req.body);
      const producto = await prisma.producto.create({ data });
      res.status(201).json(producto);
    },
    actualizar: async (req, res) => {
      const id = validarId(req.params.id);
      const data = validarProducto(req.body, req.method === "PATCH");
      const producto = await prisma.producto.update({ where: { id }, data });
      res.json(producto);
    },
    eliminar: async (req, res) => {
      const id = validarId(req.params.id);
      await prisma.producto.delete({ where: { id } });
      res.status(204).end();
    },
  };
}
