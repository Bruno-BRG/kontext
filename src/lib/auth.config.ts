import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const isLoggedIn = !!auth?.user;
      const protectedPrefixes = [
        "/home",
        "/study",
        "/dictionary",
        "/flashcards",
        "/review",
        "/stats",
        "/profile",
        "/settings",
        "/pronunciation",
        "/admin",
      ];
      const isProtected = protectedPrefixes.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
      );
      if (isProtected && !isLoggedIn) return false;
      if (pathname.startsWith("/admin") && auth?.user?.role !== "ADMIN") return false;
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id!;
        token.role = user.role;
        token.cefrLevel = user.cefrLevel;
      }
      if (trigger === "update" && session) {
        token.name = session.name ?? token.name;
        token.cefrLevel = session.cefrLevel ?? token.cefrLevel;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      session.user.cefrLevel = token.cefrLevel;
      return session;
    },
  },
} satisfies NextAuthConfig;
