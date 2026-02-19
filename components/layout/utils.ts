/**
 * @file utils.ts
 * @description 레이아웃 전용 유틸리티
 *
 * Tailwind className 조합을 위한 최소 유틸리티를 제공합니다.
 * 외부 의존성을 추가하지 않고(기능 변경 없이) 스타일 구성만 단순화합니다.
 */

export function cn(...values: Array<string | undefined | null | false>) {
  return values.filter(Boolean).join(" ");
}

