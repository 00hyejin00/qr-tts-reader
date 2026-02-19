/**
 * @file page.tsx
 * @description /p/[qrSlug] 학습 화면 (공개, 인증 불필요)
 *
 * QR 스캔 시 열리는 페이지. qr_slug로 pages 조회 후 이미지·OCR 텍스트·TTS 재생 UI 렌더.
 *
 * @dependencies supabaseAdmin, LearnClient, splitSentences
 */
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { splitSentences } from "@/lib/ocr/split-sentences";
import LearnClient from "./LearnClient";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface LearnPageProps {
  params: Promise<{ qrSlug: string }>;
}

export default async function LearnPage({ params }: LearnPageProps) {
  const { qrSlug } = await params;

  if (!qrSlug || !UUID_REGEX.test(qrSlug)) {
    notFound();
  }

  try {
    const { data: page, error } = await supabaseAdmin
      .from("pages")
      .select("id, image_url, ocr_text, page_number, book_id")
      .eq("qr_slug", qrSlug)
      .maybeSingle();

    if (error) {
      console.error("[Learn] Page fetch failed:", error);
      notFound();
    }

    if (!page) {
      notFound();
    }

    const sentences =
      page.ocr_text && page.ocr_text.trim()
        ? splitSentences(page.ocr_text)
        : [];

    return (
      <LearnClient
        imageUrl={page.image_url ?? null}
        pageNumber={page.page_number}
        sentences={sentences}
      />
    );
  } catch (e) {
    console.error("[Learn] Page fetch failed:", e);
    notFound();
  }
}
