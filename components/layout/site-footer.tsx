/**
 * @file site-footer.tsx
 * @description BookVoice 공통 푸터(디자인 전용)
 *
 * 기능 변화 없이, 전역적으로 통일된 하단 정보를 제공합니다.
 */
import { Container } from "./container";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t bg-[var(--background)]">
      <Container className="py-10">
        <div className="flex flex-col gap-2 text-sm text-[var(--muted-foreground)]">
          <div className="text-[var(--foreground)] font-medium">BookVoice</div>
          <div>책 페이지를 QR로 다시 열고, 문장을 눌러 바로 듣는 학습.</div>
          <div className="pt-3 text-xs">© {year} BookVoice. All rights reserved.</div>
        </div>
      </Container>
    </footer>
  );
}

