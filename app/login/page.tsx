// app/login/page.tsx
"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="bg-[var(--background)] min-h-[calc(100vh-3.5rem)] flex items-center justify-center">
      <div className="w-full max-w-lg rounded-2xl border bg-[var(--card)] px-10 py-12 shadow-sm text-center">
        {/* 상단 로고/타이틀 영역 */}
        <p className="text-xs font-medium text-[var(--muted-foreground)]">
          BookVoice
        </p>
        <h1 className="mt-2 text-2xl font-semibold">로그인</h1>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">
          계속하려면 카카오 또는 네이버 계정으로 로그인해 주세요.
        </p>

        {/* 카카오 / 네이버 버튼 */}
        <div className="mt-8 space-y-3">
          <button
            onClick={() => signIn("kakao", { callbackUrl: "/books" })}
            className="w-full rounded-md px-4 py-3 text-sm font-medium bg-[#FEE500] text-[#191600] hover:opacity-90 transition"
          >
            카카오로 로그인
          </button>

          <button
            onClick={() => signIn("naver", { callbackUrl: "/books" })}
            className="w-full rounded-md px-4 py-3 text-sm font-medium bg-[#03C75A] text-white hover:opacity-90 transition"
          >
            네이버로 로그인
          </button>
        </div>

        {/* 하단 안내문구 + 홈으로 돌아가기 */}
        <p className="mt-6 text-xs text-[var(--muted-foreground)]">
          로그인 후 내 책장으로 이동합니다.
        </p>
        <Link
          href="/"
          className="mt-4 block text-xs text-[var(--muted-foreground)] underline-offset-4 hover:underline"
        >
          홈으로 돌아가기
        </Link>
      </div>
    </div>
  );
}
