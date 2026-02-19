/**
 * @file google-vision.ts
 * @description Google Cloud Vision API를 이용한 OCR
 *
 * - GOOGLE_APPLICATION_CREDENTIALS: 서비스 계정 JSON 파일 경로
 * - GOOGLE_VISION_CREDENTIALS_JSON: JSON 문자열 (Vercel 등)
 * - blocks: boundingBox 좌표 기반 (하단/우측 페이지 번호 추출용)
 */
import { ImageAnnotatorClient } from "@google-cloud/vision";
import type { OcrBlock } from "./types";

function getVisionClient(): ImageAnnotatorClient {
  const credentialsJson = process.env.GOOGLE_VISION_CREDENTIALS_JSON;
  if (credentialsJson) {
    const credentials = JSON.parse(credentialsJson) as object;
    return new ImageAnnotatorClient({ credentials });
  }
  return new ImageAnnotatorClient();
}

interface Vertex {
  x?: number;
  y?: number;
}

interface VisionBlock {
  boundingBox?: { vertices?: Vertex[]; normalizedVertices?: Vertex[] };
  paragraphs?: Array<{
    words?: Array<{ text?: string; symbols?: Array<{ text?: string }> }>;
  }>;
}

function getBlockText(block: VisionBlock): string {
  const parts: string[] = [];
  for (const para of block.paragraphs ?? []) {
    for (const word of para.words ?? []) {
      const t = word.text ?? word.symbols?.map((s) => s.text ?? "").join("");
      if (t) parts.push(t);
    }
  }
  return parts.join(" ");
}

export async function ocrWithGoogleVision(buffer: Buffer): Promise<{
  text: string;
  blocks?: OcrBlock[];
}> {
  const client = getVisionClient();

  const [result] = await client.textDetection({
    image: { content: buffer.toString("base64") },
  });

  const fullText = result.fullTextAnnotation?.text?.trim() ?? "";

  let blocks: OcrBlock[] | undefined;
  try {
    const pages = result.fullTextAnnotation?.pages ?? [];
    const allBlocks: OcrBlock[] = [];

    for (const page of pages) {
      const width = page.width && page.width > 0 ? page.width : 1;
      const height = page.height && page.height > 0 ? page.height : 1;
      const pageBlocks = (page.blocks ?? []) as VisionBlock[];

      for (const block of pageBlocks) {
        const box = block.boundingBox;
        const verts = box?.normalizedVertices ?? box?.vertices;
        if (!verts?.length) continue;

        let sumX = 0;
        let sumY = 0;
        let count = 0;
        for (const v of verts) {
          const x = v.x;
          const y = v.y;
          if (typeof x === "number" && typeof y === "number") {
            sumX += x;
            sumY += y;
            count++;
          }
        }
        if (count === 0) continue;

        const xCenter = box?.normalizedVertices
          ? sumX / count
          : sumX / count / width;
        const yCenter = box?.normalizedVertices
          ? sumY / count
          : sumY / count / height;

        const text = getBlockText(block);
        if (text.trim()) {
          allBlocks.push({ text, xCenter, yCenter });
        }
      }
    }

    blocks = allBlocks.length > 0 ? allBlocks : undefined;
  } catch (e) {
    console.error("Google Vision blocks extraction error:", e);
  }

  return { text: fullText, blocks };
}
