import "dotenv/config";
import prisma from "./src/config/database.js";
import { createApp } from "./src/app.js";

const port = Number(process.env.PORT || 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("PORT debe ser un entero entre 1 y 65535.");
  process.exit(1);
}

try {
  await prisma.$connect();
  await prisma.$queryRaw`SELECT 1`;

  const app = createApp(prisma);
  const server = app.listen(port, () => {
    console.log(`Servidor corriendo en http://localhost:${port}`);
  });

  server.on("error", async (error) => {
    console.error(
      `No se pudo iniciar el servidor (${error.code || error.name}).`,
    );
    await prisma.$disconnect();
    process.exit(1);
  });

  let closing = false;
  const shutdown = () => {
    if (closing) return;
    closing = true;
    const timeout = setTimeout(() => process.exit(1), 10000);
    timeout.unref();
    server.close(async () => {
      await prisma.$disconnect();
      clearTimeout(timeout);
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
} catch {
  console.error(
    "No se pudo conectar a PostgreSQL. Revisa DATABASE_URL en .env y comprueba que PostgreSQL esté iniciado.",
  );
  await prisma.$disconnect();
  process.exit(1);
}
