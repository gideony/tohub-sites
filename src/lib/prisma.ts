import { PrismaClient } from "@prisma/client";

/**
 * Cliente Prisma singleton.
 *
 * Sem `DATABASE_URL` o runtime e demo em memoria (src/lib/demo-data.ts) e
 * este cliente NUNCA deve ser instanciado — por isso `prisma` e um Proxy
 * preguicoso: a instancia so nasce no primeiro acesso a uma propriedade.
 * Sempre cheque `isDatabaseConfigured()` antes de consultar.
 */
export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

const globalForPrisma = globalThis as unknown as { __tohubPrisma?: PrismaClient };

export function getPrisma(): PrismaClient {
  if (!isDatabaseConfigured()) {
    throw new Error(
      "DATABASE_URL nao configurada: runtime demo em memoria. Configure o banco para usar o Prisma.",
    );
  }
  if (!globalForPrisma.__tohubPrisma) {
    globalForPrisma.__tohubPrisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }
  return globalForPrisma.__tohubPrisma;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrisma();
    const value = Reflect.get(client as object, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
