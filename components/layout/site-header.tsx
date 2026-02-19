/**
 * @file site-header.tsx
 * @description BookVoice 공통 상단 헤더(디자인 전용)
 *
 * Notion 스타일을 참고한 미니멀 헤더입니다.
 * - 좌측: 제품명(홈 링크)
 * - 우측: 내 책 링크 + 인증 버튼 + 테마 토글(기존 기능 컴포넌트 그대로 사용)
 *
 * @dependencies
 * - next/link
 * - AuthButton, ThemeToggle (기능은 그대로)
 */
import Link from "next/link";
import { AuthButton } from "@/components/auth-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Container } from "./container";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b bg-[var(--background)]/80 backdrop-blur">
      <Container className="flex h-14 items-center justify-between">
        <Link href="/" className="font-semibold tracking-tight">
          BookVoice
        </Link>

        <div className="flex items-center gap-3">
          <Link
            href="/books"
            className="text-sm font-medium text-[var(--foreground)] hover:text-[var(--muted-foreground)] transition-colors"
          >
            내 책
          </Link>
          <AuthButton />
          <ThemeToggle />
        </div>
      </Container>
    </header>
  );
}

