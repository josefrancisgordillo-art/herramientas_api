import express from "express";
import cors from "cors";
import { createProductoRouter } from "./routes/productos.js";
import { errorHandler, HttpError } from "./middleware/errorHandler.js";

export function createApp(prisma) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/", (req, res) => {
    res.json({ message: "API EJECUTANDO CORRECTAMENTE" });
  });

  app.get("/health", async (req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: "ok", database: "connected" });
    } catch {
      throw new HttpError(503, "No se pudo conectar a PostgreSQL.");
    }
  });

  app.use("/api/productos", createProductoRouter(prisma));
  app.use((req, res) => {
    res.status(404).json({ error: "Ruta no encontrada." });
  });
  app.use(errorHandler);
  return app;
}
