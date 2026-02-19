/**
 * @file ocr-space.ts
 * @description OCR.space REST API를 이용한 OCR (fallback)
 *
 * - 무료: 25,000 req/월
 * - 한국어: OCRModes.Korea 등
 */
export async function ocrWithOcrSpace(
  buffer: Buffer,
  apiKey: string
): Promise<{ text: string }> {
  const base64 = buffer.toString("base64");
  const formData = new FormData();
  formData.append("base64Image", `data:image/jpeg;base64,${base64}`);
  formData.append("apikey", apiKey);
  formData.append("language", "kor");
  formData.append("OCREngine", "2"); // v2 engine

  const res = await fetch("https://api.ocr.space/parse/image", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    if (res.status === 429) {
      console.warn("OCR.space rate limit (429)");
    }
    throw new Error(`OCR.space API error: ${res.status}`);
  }

  const data = (await res.json()) as {
    ParsedResults?: Array<{ ParsedText?: string }>;
    ErrorMessage?: string;
  };

  if (data.ErrorMessage) {
    throw new Error(`OCR.space: ${data.ErrorMessage}`);
  }

  const parsed = data.ParsedResults?.[0]?.ParsedText;
  return { text: parsed?.trim() ?? "" };
}
