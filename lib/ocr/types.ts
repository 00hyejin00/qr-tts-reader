/**
 * @file types.ts
 * @description OCR 관련 공통 타입
 *
 * - OcrBlock: 좌표 기반 페이지 번호 추출용 (Google Vision blocks)
 */
export interface OcrBlock {
  text: string;
  /** 정규화 Y 중심 (0=상단, 1=하단) */
  yCenter: number;
  /** 정규화 X 중심 (0=좌측, 1=우측) */
  xCenter: number;
}
