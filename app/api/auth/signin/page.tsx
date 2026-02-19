"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { Container } from "@/components/layout/container";

export default function SignInPage() {
  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[var(--background)]">
      <Container className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center py-14">
        <div className="w-full max-w-md rounded-2xl border bg-[var(--card)] p-7 shadow-sm">
          <div className="space-y-2 text-center">
            <div className="text-sm font-medium tracking-tight">BookVoice</div>
            <h1 className="text-2xl font-semibold tracking-tight">로그인</h1>
            <p className="text-sm text-[var(--muted-foreground)]">
              계속하려면 카카오 또는 네이버 계정으로 로그인해 주세요.
            </p>
          </div>

          <div className="mt-7 space-y-3">
            <button
              onClick={() => signIn("kakao", { callbackUrl: "/books" })}
              className="w-full rounded-md border bg-[#FEE500] px-4 py-2 text-sm font-medium text-black hover:brightness-95"
            >
              카카오로 로그인
            </button>

            <button
              onClick={() => signIn("naver", { callbackUrl: "/books" })}
              className="w-full rounded-md border bg-[#03C75A] px-4 py-2 text-sm font-medium text-white hover:brightness-95"
            >
              네이버로 로그인
            </button>
          </div>

          <div className="mt-6 text-center text-xs text-[var(--muted-foreground)]">
            로그인 후 내 책장으로 이동합니다.
          </div>

          <div className="mt-6 flex justify-center">
            <Link
              href="/"
              className="text-xs text-[var(--muted-foreground)] underline-offset-4 hover:underline"
            >
              홈으로 돌아가기
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
