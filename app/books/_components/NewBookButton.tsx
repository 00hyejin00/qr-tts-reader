// app/books/_components/NewBookButton.tsx
"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";

type Theme = "light" | "dark";

export function NewBookButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>("light");

  // ✅ 현재 html 태그에 붙은 dark 클래스 보고 테마 감지
  useEffect(() => {
    const root = document.documentElement;

    const updateTheme = () => {
      setTheme(root.classList.contains("dark") ? "dark" : "light");
    };

    // 처음 한 번 체크
    updateTheme();

    // dark 클래스 토글을 감지하기 위해 MutationObserver 사용
    const observer = new MutationObserver(() => {
      updateTheme();
    });

    observer.observe(root, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  const handleClick = async () => {
    const title = window.prompt("새 책 제목을 입력하세요");

    if (!title || !title.trim()) return;

    try {
      setError(null);

      const res = await fetch("/api/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim() }),
      });

      if (!res.ok) {
        let msg = "책을 생성하는 중 오류가 발생했습니다.";
        try {
          const data = await res.json();
          if (data?.error) msg = data.error;
        } catch {}
        throw new Error(msg);
      }

      const data = await res.json();
      const bookId = data?.id as string | undefined;

      if (!bookId) {
        throw new Error("새로 생성된 책 ID를 찾을 수 없습니다.");
      }

      startTransition(() => {
        router.push(`/books/${bookId}`);
      });
    } catch (e: any) {
      console.error(e);
      setError(e?.message ?? "알 수 없는 오류가 발생했습니다.");
    }
  };

  // ✅ 테마에 따라 버튼 색상 나누기
  const isDark = theme === "dark";

  const backgroundColor = isDark ? "#1E3A8A" : "#0F3F98";      // 다크: 차분한 네이비
  const hoverBackgroundColor = isDark ? "#1E40AF" : "#0C327A"; // 다크 hover도 살짝만 밝게
  const focusRingColor = isDark ? "#1E40AF" : "#0F3F98";

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        // 🔥 색/모양은 전부 인라인 style에서 통제 (전역 CSS 영향 최소화)
        style={{
          backgroundColor,
          color: "#FFFFFF",
          borderRadius: 12, // v0처럼 살짝 둥근 사각형
          paddingInline: 24,
          paddingBlock: 10,
          fontSize: "0.875rem",
          fontWeight: 600,
          boxShadow: "0 1px 2px rgba(15,23,42,0.15)",
          lineHeight: 1.25,
          border: "none",
          cursor: isPending ? "not-allowed" : "pointer",
          transition: "background-color 150ms ease-out, box-shadow 150ms ease-out",
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLButtonElement).style.backgroundColor =
            hoverBackgroundColor;
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLButtonElement).style.backgroundColor =
            backgroundColor;
        }}
        className="
          inline-flex items-center justify-center
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-offset-2
          disabled:opacity-60
        "
        // focus ring 색상은 style로 한 번 더 강제
        onFocus={(e) => {
          (e.currentTarget as HTMLButtonElement).style.boxShadow =
            `0 0 0 2px ${focusRingColor}`;
        }}
        onBlur={(e) => {
          (e.currentTarget as HTMLButtonElement).style.boxShadow =
            "0 1px 2px rgba(15,23,42,0.15)";
        }}
      >
        {isPending ? "생성 중..." : "+ 새 책 만들기"}
      </button>

      {error && (
        <p className="max-w-xs text-right text-xs text-red-500">
          {error}
        </p>
      )}
    </div>
  );
}
