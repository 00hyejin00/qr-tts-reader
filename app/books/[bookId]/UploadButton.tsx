// app/books/[bookId]/UploadButton.tsx
"use client";

import { useRef, useState } from "react";

export default function UploadButton({ bookId }: { bookId: string }) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`/api/books/${bookId}/pages`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const msg =
          (data as { error?: string })?.error ??
          "업로드 중 오류가 발생했습니다.";
        alert(msg);
        return;
      }

      // 업로드 후 새로고침
      window.location.reload();
    } catch (err) {
      console.error("페이지 업로드 실패:", err);
      const msg = err instanceof Error ? err.message : String(err);
      const isNetworkError =
        err instanceof TypeError ||
        msg.toLowerCase().includes("fetch") ||
        msg.toLowerCase().includes("network");
      alert(
        isNetworkError
          ? "네트워크 오류가 발생했습니다. 연결을 확인한 후 다시 시도하세요."
          : "업로드 도중 알 수 없는 오류가 발생했습니다."
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleChange}
      />
      <button
        type="button"
        onClick={handleClick}
        className="rounded-xl border px-4 py-2 text-sm font-medium
                   bg-[var(--card)] hover:bg-[var(--accent)]
                   transition"
      >
        {isUploading ? "업로드 중..." : "페이지 이미지 업로드"}
      </button>
    </>
  );
}
