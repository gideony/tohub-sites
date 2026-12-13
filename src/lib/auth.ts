import { compare, hashSync } from "bcryptjs";
import { getServerSession, type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import type { Role } from "./demo-data";

declare module "next-auth" {
  interface User {
    role: Role;
    customerId: string | null;
  }
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: Role;
      customerId: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    customerId: string | null;
  }
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  customerId: string | null;
}

interface DemoUser extends SessionUser {
  passwordHash: string;
}

/**
 * Usuarios de DEMONSTRACAO (senhas documentadas no README e na tela de
 * login). O hash bcrypt e derivado na inicializacao do modulo para nao
 * versionar hashes; a verificacao no login e sempre via bcrypt.compare.
 * Em producao, use apenas usuarios do banco (Prisma) e desative a demo.
 */
export const DEMO_USERS: DemoUser[] = [
  {
    id: "user-admin",
    name: "Admin ToHub",
    email: "admin@tohub.com.br",
    role: "SUPER_ADMIN",
    customerId: null,
    passwordHash: hashSync("admin123", 10),
  },
  {
    id: "user-cliente",
    name: "Cliente Exemplo",
    email: "cliente@exemplo.com.br",
    role: "CUSTOMER_ADMIN",
    customerId: "cust-provedor",
    passwordHash: hashSync("cliente123", 10),
  },
  {
    id: "user-editor",
    name: "Editor Exemplo",
    email: "editor@exemplo.com.br",
    role: "EDITOR",
    customerId: "cust-provedor",
    passwordHash: hashSync("editor123", 10),
  },
];

/** Credenciais demo para exibir na tela de login (apenas desenvolvimento). */
export const DEMO_CREDENTIALS = [
  { label: "Super admin", email: "admin@tohub.com.br", password: "admin123", home: "/admin" },
  { label: "Cliente", email: "cliente@exemplo.com.br", password: "cliente123", home: "/cliente" },
  { label: "Editor", email: "editor@exemplo.com.br", password: "editor123", home: "/cliente" },
] as const;

/** Pagina inicial pos-login conforme o papel. */
export function homeForRole(role: Role): string {
  return role === "SUPER_ADMIN" ? "/admin" : "/cliente";
}

async function authorize(credentials: Record<string, string> | undefined) {
  const email = credentials?.email?.trim().toLowerCase();
  const password = credentials?.password ?? "";
  if (!email || !password) return null;

  // 1) Banco de dados, quando configurado. Se o usuario existe no banco,
  //    a senha dele e a unica valida (sem fallback para a demo).
  if (process.env.DATABASE_URL) {
    try {
      const { prisma } = await import("./prisma");
      const dbUser = await prisma.user.findUnique({ where: { email } });
      if (dbUser) {
        if (!dbUser.isActive) return null;
        const valid = await compare(password, dbUser.passwordHash);
        if (!valid) return null;
        return {
          id: dbUser.id,
          name: dbUser.name,
          email: dbUser.email,
          role: dbUser.role as Role,
          customerId: dbUser.customerId,
        };
      }
    } catch (error) {
      // Banco indisponivel nao deve derrubar a demo local; registra e segue.
      console.error("[auth] Falha ao consultar usuario no banco:", error);
    }
  }

  // 2) Runtime demo em memoria.
  const demoUser = DEMO_USERS.find((user) => user.email === email);
  if (!demoUser) return null;
  const valid = await compare(password, demoUser.passwordHash);
  if (!valid) return null;
  return {
    id: demoUser.id,
    name: demoUser.name,
    email: demoUser.email,
    role: demoUser.role,
    customerId: demoUser.customerId,
  };
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "E-mail e senha",
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      authorize,
    }),
  ],
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.customerId = user.customerId;
      }
      return token;
    },
    async session({ session, token }) {
      session.user = {
        id: token.id,
        name: token.name ?? "",
        email: token.email ?? "",
        role: token.role,
        customerId: token.customerId ?? null,
      };
      return session;
    },
  },
};

/** Usuario da sessao atual (Server Components / Route Handlers) ou null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await getServerSession(authOptions);
  return session?.user ?? null;
}

/** Como getSessionUser, mas lanca se nao houver sessao (uso em APIs). */
export async function requireSessionUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new Error("Nao autenticado.");
  return user;
}
