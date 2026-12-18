import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "src/models/prisma/schema.prisma",
  migrations: {
    path: "src/models/prisma/migrations",
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
