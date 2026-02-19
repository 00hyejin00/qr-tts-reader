// components/auth-button.tsx
"use client";

import { signIn, signOut, useSession } from "next-auth/react";

export function AuthButton() {
  const { data: session, status } = useSession();

  // 로딩 중
  if (status === "loading") {
    return (
      <button className="rounded-md border px-3 py-1 text-xs md:text-sm" disabled>
        확인 중...
      </button>
    );
  }

  // 로그인 안 된 상태 → 메인에서는 "로그인" 버튼 한 개만
  if (!session) {
    return (
      <button
        onClick={() => signIn()} // Provider 지정 안 하면 /auth/signin 페이지로 이동
        className="rounded-md border px-3 py-1 text-xs hover:bg-[var(--muted)] md:text-sm"
      >
        로그인
      </button>
    );
  }

  // 로그인 된 상태 → 프로필 + 로그아웃
  const user = session.user;

  return (
    <div className="flex items-center gap-2">
      {user?.image && (
        <img
          src={user.image}
          alt={user.name ?? "프로필"}
          className="h-7 w-7 rounded-full border"
        />
      )}
      <span className="max-w-[120px] truncate text-xs text-[var(--muted-foreground)] md:text-sm">
        {user?.name ?? "사용자"}
      </span>
      <button
        onClick={() => signOut({ callbackUrl: "/" })}
        className="rounded-md border px-2 py-1 text-xs hover:bg-[var(--muted)] md:text-sm"
      >
        로그아웃
      </button>
    </div>
  );
}
