// app/books/NewBookButton.tsx
"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/**
 * /books 페이지 우측 상단의 "새 책 만들기" 버튼
 *
 * - 클릭 시 window.prompt로 제목 입력
 * - /api/books 로 POST 요청
 * - 성공하면 /books/[id] 로 이동
 */
export default function NewBookButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleClick = async () => {
    const input = window.prompt("새 책의 제목을 입력하세요.", "");

    // 취소 누르면 아무것도 안 함
    if (input === null) return;

    const title = input.trim();
    if (!title) {
      alert("제목을 입력해 주세요.");
      return;
    }

    try {
      const res = await fetch("/api/books", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        console.error("create book error", data);
        alert("책을 만드는 중 오류가 발생했습니다.");
        return;
      }

      const data = await res.json();
      const bookId = data.id as string | undefined;

      if (!bookId) {
        alert("새로 만든 책의 ID를 찾을 수 없습니다.");
        return;
      }

      // 책 상세 페이지로 이동
      startTransition(() => {
        router.push(`/books/${bookId}`);
      });
    } catch (e) {
      console.error(e);
      alert("책을 만드는 중 오류가 발생했습니다.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-[var(--muted)] transition-colors"
    >
      {isPending ? "생성 중..." : "새 책 만들기"}
    </button>
  );
}
