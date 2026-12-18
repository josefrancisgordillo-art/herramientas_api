import { Router } from "express";
import { createProductoController } from "../controllers/productos.js";

export function createProductoRouter(prisma) {
  const router = Router();
  const controller = createProductoController(prisma);
  router.get("/", controller.listar);
  router.get("/:id", controller.obtener);
  router.post("/", controller.crear);
  router.put("/:id", controller.actualizar);
  router.patch("/:id", controller.actualizar);
  router.delete("/:id", controller.eliminar);
  return router;
}
