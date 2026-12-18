import "dotenv/config";
import { Client } from "pg";

async function prepararBase() {
  if (!process.env.DATABASE_URL) {
    throw new Error("Falta DATABASE_URL. Configura tu conexión en .env.");
  }

  const url = new URL(process.env.DATABASE_URL);
  if (!["postgres:", "postgresql:"].includes(url.protocol)) {
    throw new Error("DATABASE_URL debe ser una conexión de PostgreSQL.");
  }

  const nombre = decodeURIComponent(url.pathname.slice(1));
  if (!nombre) {
    throw new Error("Indica el nombre de la base de datos en DATABASE_URL.");
  }

  const target = new Client({
    connectionString: url.toString(),
    connectionTimeoutMillis: 5000,
  });

  try {
    await target.connect();
    return;
  } catch (error) {
    // Solo intentamos crear la base cuando PostgreSQL confirma que no existe.
    if (error.code !== "3D000") throw error;
  } finally {
    await target.end();
  }

  url.pathname = "/postgres";
  url.searchParams.delete("schema");
  const admin = new Client({
    connectionString: url.toString(),
    connectionTimeoutMillis: 5000,
  });

  try {
    await admin.connect();
    const existente = await admin.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [nombre],
    );
    if (existente.rowCount === 0) {
      // Los nombres de bases son identificadores: se escapan con comillas dobles.
      const identificador = '"' + nombre.replaceAll('"', '""') + '"';
      try {
        await admin.query(`CREATE DATABASE ${identificador}`);
        console.log("Base de datos creada correctamente.");
      } catch (error) {
        // Otro arranque puede haber creado la misma base mientras tanto.
        if (error.code !== "42P04") throw error;
      }
    }
  } finally {
    await admin.end();
  }
}

try {
  await prepararBase();
} catch (error) {
  if (error.code === "42501") {
    console.error(
      "Tu usuario no tiene permiso para crear o acceder a la base. Créala desde DBeaver con un usuario autorizado y revisa DATABASE_URL.",
    );
  } else if (
    !process.env.DATABASE_URL ||
    error instanceof TypeError ||
    !error.code
  ) {
    console.error(
      "No se pudo preparar la base. Revisa el formato de DATABASE_URL en .env.",
    );
  } else {
    console.error(
      `No se pudo preparar la base (${error.code}). Revisa PostgreSQL y tus credenciales en .env.`,
    );
  }
  process.exitCode = 1;
}
