/**
 * @file split-sentences.ts
 * @description OCR 텍스트를 문장 단위로 분리하는 유틸
 *
 * - 문장 구분자: `.`, `!`, `?`, 줄바꿈(`\n`)
 * - 분리 실패/빈 값 시 전체를 하나의 블록으로 반환
 *
 * @dependencies 없음
 */

/**
 * ocr_text를 문장 단위로 분리합니다.
 * @param text - OCR로 추출한 원문 텍스트
 * @returns 문장 배열. 분리 실패 시 전체를 하나의 블록으로 반환
 */
export function splitSentences(text: string | null | undefined): string[] {
  const trimmed = text?.trim();
  if (!trimmed) return [];

  try {
    // 문장 끝(. ! ?) 뒤의 공백 또는 줄바꿈을 기준으로 분리 (구두점 유지)
    const parts = trimmed.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
    return parts.length > 0 ? parts : [trimmed];
  } catch {
    return [trimmed];
  }
}
