/**
 * @file container.tsx
 * @description BookVoice 공통 레이아웃 컨테이너 컴포넌트
 *
 * 주요 목적:
 * - 페이지 전반에서 동일한 최대 폭/좌우 패딩을 제공해 Notion풍(여백 중심) 레이아웃을 유지합니다.
 * - 기능(라우팅/데이터/인증)에는 영향을 주지 않고, 순수하게 레이아웃만 담당합니다.
 *
 * @dependencies
 * - React
 */
import type { ReactNode } from "react";
import { cn } from "./utils";

export function Container({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl px-4 md:px-6 lg:px-8", className)}>
      {children}
    </div>
  );
}

