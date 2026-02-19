/**
 * @file BookDetailClient.tsx
 * @description 책 상세 페이지 클라이언트 컴포넌트
 *
 * selectedIds, 삭제 로직 관리. 헤더(제목 + 업로드 + 삭제 버튼) + PageList 렌더.
 * 체크박스는 페이지 제목 앞, 삭제 버튼은 헤더 오른쪽(업로드 옆), 선택 시에만 표시.
 *
 * @dependencies PageList, UploadButton
 */

"use client";

import { useRouter } from "next/navigation";
import { useTransition, useState } from "react";
import PageList from "./PageList";
import UploadButton from "./UploadButton";

interface Page {
  id: string;
  page_number: number | null;
  image_url: string;
  qr_slug: string | null;
  created_at: string;
}

interface BookDetailClientProps {
  book: { id: string; title: string; created_at: string };
  pages: Page[];
  bookId: string;
}

export default function BookDetailClient({
  book,
  pages,
  bookId,
}: BookDetailClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleSelect = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`선택한 ${selectedIds.size}개 페이지를 삭제하시겠습니까?`))
      return;

    try {
      const res = await fetch(`/api/books/${bookId}/pages`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageIds: Array.from(selectedIds) }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error((data as { error?: string })?.error ?? "삭제 실패");
      }
      setSelectedIds(new Set());
      startTransition(() => router.refresh());
    } catch (e) {
      console.error(e);
      alert(e instanceof Error ? e.message : "삭제 중 오류가 발생했습니다.");
    }
  };

  return (
    <div className="bg-[var(--background)] min-h-[calc(100vh-3.5rem)]">
      <div className="max-w-4xl mx-auto px-4 py-8 md:py-12">
        {/* 헤더: 제목 + 업로드 + 삭제(선택 시) */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {book.title}
            </h1>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">
              생성일: {formatDate(book.created_at)}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <UploadButton bookId={bookId} />
            {selectedIds.size > 0 && (
              <button
                type="button"
                onClick={handleDeleteSelected}
                disabled={isPending}
                className="text-sm px-4 py-2 rounded-xl border border-red-500/50
                  bg-red-500/10 text-red-600 dark:text-red-400
                  hover:bg-red-500/20 disabled:opacity-50"
              >
                선택 삭제 ({selectedIds.size}개)
              </button>
            )}
          </div>
        </div>

        <h2 className="text-sm font-semibold mb-4">페이지 목록</h2>

        {pages.length === 0 ? (
          <div className="rounded-2xl border bg-[var(--card)] p-12 text-center">
            <p className="text-sm text-[var(--muted-foreground)]">
              아직 업로드된 페이지가 없습니다. 상단의 &quot;페이지 이미지
              업로드&quot; 버튼으로 첫 페이지를 추가해 보세요.
            </p>
          </div>
        ) : (
          <PageList
            pages={pages}
            selectedIds={selectedIds}
            onSelect={handleSelect}
          />
        )}
      </div>
    </div>
  );
}
