import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";

if (!process.env.DATABASE_URL?.trim()) {
  throw new Error("Defina DATABASE_URL no arquivo backend/.env.");
}

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  // O contrato HTTP usa UTC independentemente do fuso configurado no PostgreSQL.
  options: "-c timezone=UTC",
});

export const prisma = new PrismaClient({ adapter });
