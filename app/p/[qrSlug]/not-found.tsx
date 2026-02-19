/**
 * @file not-found.tsx
 * @description /p/[qrSlug] 404 페이지
 *
 * 유효하지 않은 qr_slug 또는 페이지 없음 시 표시.
 */
import Link from "next/link";
import { Container } from "@/components/layout/container";

export default function LearnNotFound() {
  return (
    <Container className="py-16">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">페이지를 찾을 수 없습니다</h1>
        <p className="mt-2 text-muted-foreground">
          QR 코드가 올바르지 않거나 해당 페이지가 존재하지 않습니다.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-foreground px-4 py-2 text-background hover:opacity-90"
        >
          홈으로
        </Link>
      </div>
    </Container>
  );
}
