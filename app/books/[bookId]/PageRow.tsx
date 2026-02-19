// app/books/[bookId]/PageRow.tsx
"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

interface PageRowProps {
  page: {
    id: string;
    page_number: number | null;
    image_url: string;
    qr_slug: string | null;
    created_at: string;
  };
  isSelected?: boolean;
  onSelect?: (id: string, checked: boolean) => void;
}

export default function PageRow({
  page,
  isSelected = false,
  onSelect,
}: PageRowProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const isToday = (date: Date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    if (isToday(date)) {
      return date.toLocaleString("ko-KR", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleEditPageNumber = async () => {
    const current =
      page.page_number !== null ? String(page.page_number) : "";

    const input = window.prompt(
      "페이지 번호를 입력하세요.\n비워두면 '페이지 번호 없음'으로 표시됩니다.",
      current
    );

    if (input === null) return; // 취소

    const trimmed = input.trim();
    let newPageNumber: number | null = null;

    if (trimmed !== "") {
      const parts = trimmed.split(/[,\s]+/).map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 1) {
        const parsed = Number(parts[0]);
        if (!Number.isNaN(parsed)) newPageNumber = parsed;
      }
      if (newPageNumber === null) {
        alert("숫자를 입력해 주세요.");
        return;
      }
    }

    try {
      const res = await fetch(`/api/pages/${page.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ page_number: newPageNumber }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        console.error("PATCH /api/pages error", data);
        alert("페이지 번호 수정 중 오류가 발생했습니다.");
        return;
      }

      // 서버 데이터 다시 불러오기
      startTransition(() => {
        router.refresh();
      });
    } catch (e) {
      console.error(e);
      alert("페이지 번호 수정 중 오류가 발생했습니다.");
    }
  };

  const label =
    page.page_number !== null
      ? `페이지 ${page.page_number}`
      : "페이지 번호 없음";

  const handleQrDownload = async () => {
    if (!page.qr_slug) return;
    try {
      const res = await fetch(`/api/qr/${page.qr_slug}`);
      if (!res.ok) throw new Error("다운로드 실패");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `qr-page-${page.qr_slug.slice(0, 8)}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      alert("QR 다운로드에 실패했습니다.");
    }
  };

  const hasQrSlug = !!page.qr_slug;

  return (
    <div className="flex items-center justify-between rounded-lg border bg-[var(--card)] px-4 py-3">
      <div className="flex items-center gap-3">
        {onSelect && (
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => onSelect(page.id, e.target.checked)}
            className="h-4 w-4 rounded border-gray-300"
            aria-label={`${label} 선택`}
          />
        )}
        <div>
          <button
          type="button"
          onClick={handleEditPageNumber}
          className="text-sm font-medium hover:underline"
          disabled={isPending}
        >
          {label}
        </button>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          업로드일: {formatDate(page.created_at)}
        </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <a
          href={page.image_url}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-[var(--ring)] hover:underline"
        >
          이미지 보기
        </a>
        {hasQrSlug && (
          <>
            <a
              href={`/api/qr/${page.qr_slug}`}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-[var(--ring)] hover:underline"
            >
              QR 보기
            </a>
            <button
              type="button"
              onClick={handleQrDownload}
              className="text-xs text-[var(--ring)] hover:underline"
            >
              QR 다운로드
            </button>
          </>
        )}
      </div>
    </div>
  );
}
