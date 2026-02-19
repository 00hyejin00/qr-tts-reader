// app/books/[bookId]/_components/UploadPageButton.tsx
"use client";

import { useRef, useState, ChangeEvent } from "react";
import { useRouter } from "next/navigation";

interface UploadPageButtonProps {
  bookId: string;
}

export function UploadPageButton({ bookId }: UploadPageButtonProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // 버튼 클릭 → 숨겨진 input 클릭
  const handleClick = () => {
    fileInputRef.current?.click();
  };

  // 파일 선택 시 호출
  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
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
        let msg = "업로드 중 오류가 발생했습니다.";
        try {
          const data = await res.json();
          if (data?.error) msg = data.error;
        } catch {
          // ignore json parse error
        }
        alert(msg);
        return;
      }

      // 성공 → 페이지 목록 새로고침
      router.refresh();
    } catch (err) {
      console.error("페이지 업로드 실패:", err);
      alert("업로드 도중 알 수 없는 오류가 발생했습니다.");
    } finally {
      setIsUploading(false);
      // 같은 파일을 다시 선택해도 onChange가 호출되도록 초기화
      e.target.value = "";
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <button
        type="button"
        onClick={handleClick}
        disabled={isUploading}
        className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-[var(--muted)] transition-colors disabled:opacity-60"
      >
        {isUploading ? "업로드 중..." : "페이지 이미지 업로드"}
      </button>
    </>
  );
}
