/**
 * @file index.ts
 * @description OCR 추상화 레이어
 *
 * - ocrImage: 이미지 Buffer를 받아 OCR 텍스트 및 blocks(선택) 반환
 * - 1순위: Google Cloud Vision (text + blocks)
 * - 2순위: OCR.space (text만)
 * - env 미설정 시 빈 문자열 반환 (graceful degradation)
 */
import type { OcrBlock } from "./types";
import { ocrWithGoogleVision } from "./google-vision";
import { ocrWithOcrSpace } from "./ocr-space";

const OCR_TIMEOUT_MS = 15_000;

export interface OcrResult {
  text: string;
  blocks?: OcrBlock[];
}

async function withTimeout<T>(
  promise: Promise<T>,
  ms: number
): Promise<T> {
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("OCR timeout")), ms)
  );
  return Promise.race([promise, timeout]);
}

type OcrFallbackResult = { text: string; blocks?: OcrBlock[] };

/**
 * 이미지 Buffer에 대해 OCR 수행.
 * 실패 시 빈 문자열 반환 (페이지 생성은 계속 진행).
 */
export async function ocrImage(buffer: Buffer): Promise<OcrResult> {
  const result = await runOcrWithFallback(buffer).catch((e) => {
    console.error("OCR error:", e);
    return { text: "" } as OcrFallbackResult;
  });
  return { text: result.text ?? "", blocks: result.blocks };
}

async function runOcrWithFallback(buffer: Buffer): Promise<OcrFallbackResult> {
  // 1순위: Google Vision
  const hasGoogleCreds =
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    process.env.GOOGLE_VISION_CREDENTIALS_JSON;

  if (hasGoogleCreds) {
    try {
      const result = await withTimeout(
        ocrWithGoogleVision(buffer),
        OCR_TIMEOUT_MS
      );
      if (result.text !== undefined) return result;
    } catch (e) {
      console.error("Google Vision OCR failed:", e);
    }
  }

  // 2순위: OCR.space (blocks 없음)
  const ocrSpaceKey = process.env.OCR_SPACE_API_KEY;
  if (ocrSpaceKey) {
    try {
      const result = await withTimeout(
        ocrWithOcrSpace(buffer, ocrSpaceKey),
        OCR_TIMEOUT_MS
      );
      if (result.text !== undefined) return result;
    } catch (e) {
      console.error("OCR.space OCR failed:", e);
    }
  }

  return { text: "" };
}
