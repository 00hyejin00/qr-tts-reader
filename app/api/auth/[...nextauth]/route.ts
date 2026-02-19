// app/api/auth/[...nextauth]/route.ts
import NextAuth, { type NextAuthOptions } from "next-auth";
import KakaoProvider from "next-auth/providers/kakao";
import NaverProvider from "next-auth/providers/naver";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const authOptions: NextAuthOptions = {
  providers: [
    KakaoProvider({
      clientId: process.env.KAKAO_CLIENT_ID as string,
      clientSecret: process.env.KAKAO_CLIENT_SECRET as string,
    }),
    NaverProvider({
      clientId: process.env.NAVER_CLIENT_ID as string,
      clientSecret: process.env.NAVER_CLIENT_SECRET as string,
      profile(profile) {
        const resp: any = (profile as any).response ?? profile;
        return {
          id: resp.id,
          name: resp.name ?? resp.nickname ?? "네이버 사용자",
          email: resp.email,
          image: resp.profile_image,
        };
      },
    }),
  ],

  // JWT 전략
  session: { strategy: "jwt" },

  // ✅ jwt / session / redirect 콜백: 딱 한 번만 정의

  callbacks: {
    async jwt({ token, account }) {
      if (account) {
        console.log("🔵 JWT callback - provider:", account.provider);
        (token as any).provider = account.provider;
        (token as any).provider_user_id = account.providerAccountId;
      }
      return token;
    },

    async session({ session, token }) {
      console.log("🟢 SESSION callback - provider:", (token as any).provider);
      if (session.user && (token as any).provider) {
        (session.user as any).provider = (token as any).provider;
        (session.user as any).provider_user_id = (token as any).provider_user_id;
      }
      return session;
    },

  },

  // Supabase users 동기화 (있어도 되고, 이미 쓰고 있으면 ㄱㅊ)
  events: {
    async signIn({ user, account }) {
      console.log("🟣 SIGNIN event - provider:", account?.provider);
      try {
        if (!account) return;

        const provider = account.provider;
        const providerUserId = account.providerAccountId;

        await supabaseAdmin
          .from("users")
          .upsert(
            {
              provider,
              provider_user_id: providerUserId,
              name: user.name ?? null,
              email: user.email ?? null,
              avatar_url: (user as any).image ?? null,
              updated_at: new Date().toISOString(),
            },
            {
              onConflict: "provider,provider_user_id",
            }
          );
      } catch (e) {
        console.error("Supabase user upsert error", e);
      }
    },
  },
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
