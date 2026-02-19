/**
 * @file extract-page-number.ts
 * @description OCR 텍스트에서 페이지 번호 후보 추출
 *
 * - extractPageNumberFromOcrText: 텍스트 기반 (OCR.space, fallback)
 * - extractPageNumberFromBlocks: 좌표 기반 (Google Vision, 하단 좌·우 모서리 영역)
 * - 연도(1900~2099) 제외, 단독 숫자/명시적 패턴 우선
 */
import type { OcrBlock } from "./types";
const LAST_LINES_COUNT = 5;
const VALID_PAGE_RANGE = { min: 1, max: 9999 };
const YEAR_MIN = 1900;
const YEAR_MAX = 2099;

/** 연도 범위(출판연도 등)인지 판별 */
function isYearCandidate(n: number): boolean {
  return n >= YEAR_MIN && n <= YEAR_MAX;
}

/** 유효한 페이지 번호 후보인지 (연도 제외) */
function isValidPageCandidate(n: number): boolean {
  if (Number.isNaN(n)) return false;
  if (n < VALID_PAGE_RANGE.min || n > VALID_PAGE_RANGE.max) return false;
  if (isYearCandidate(n)) return false;
  return true;
}

/** 단독 숫자 줄: ^\s*\d{1,4}\s*$ */
const STANDALONE_NUMBER_LINE = /^\s*(\d{1,4})\s*$/;

/** p. 42, page 42 패턴 */
const PAGE_PREFIX_PATTERN = /(?:p\.?|page)\s*(\d{1,4})\b/gi;

/** - 42 - 패턴 (가운데 숫자) */
const DASH_NUMBER_PATTERN = /-\s*(\d{1,4})\s*-/;

/** 숫자 | 텍스트 (예: 30 | 정답 및 해설) */
const NUMBER_PIPE_PREFIX = /(\d{1,4})\s*\|/g;

/** 텍스트 | 숫자 (예: 차례 | 31) */
const PIPE_NUMBER_SUFFIX = /\|\s*(\d{1,4})\b/g;

/** 좌표 기반: 하단 영역 Y 임계값 (이미지 하단 35%) */
const BOTTOM_Y_THRESHOLD = 0.65;

/** 좌표 기반: 좌측 모서리 X 최대값 (왼쪽 페이지 번호 영역) */
const LEFT_X_MAX = 0.35;

/** 좌표 기반: 우측 모서리 X 최소값 (오른쪽 페이지 번호 영역) */
const RIGHT_X_MIN = 0.65;

/** Center: 하단 가운데 (책 중앙 푸터 "- 42 -" 등) */
const CENTER_LEFT_X = 0.35;
const CENTER_RIGHT_X = 0.65;

/**
 * 단일 텍스트에서 페이지 번호 추출 (패턴 적용).
 * blocks용 헬퍼.
 */
function extractNumberFromText(text: string): number | null {
  if (!text?.trim()) return null;
  const t = text.trim();

  const m = t.match(STANDALONE_NUMBER_LINE);
  if (m) {
    const n = parseInt(m[1], 10);
    if (isValidPageCandidate(n)) return n;
  }
  const pipePrefixMatch = t.match(/(\d{1,4})\s*\|/);
  if (pipePrefixMatch) {
    const n = parseInt(pipePrefixMatch[1], 10);
    if (isValidPageCandidate(n)) return n;
  }
  const pipeSuffixMatch = t.match(/\|\s*(\d{1,4})\b/);
  if (pipeSuffixMatch) {
    const n = parseInt(pipeSuffixMatch[1], 10);
    if (isValidPageCandidate(n)) return n;
  }
  const pagePrefixMatch = t.match(/(?:p\.?|page)\s*(\d{1,4})\b/i);
  if (pagePrefixMatch) {
    const n = parseInt(pagePrefixMatch[1], 10);
    if (isValidPageCandidate(n)) return n;
  }
  const dashMatch = t.match(DASH_NUMBER_PATTERN);
  if (dashMatch) {
    const n = parseInt(dashMatch[1], 10);
    if (isValidPageCandidate(n)) return n;
  }
  const generic = [...t.matchAll(/\b(\d{1,4})\b/g)];
  for (let i = generic.length - 1; i >= 0; i--) {
    const n = parseInt(generic[i][1], 10);
    if (isValidPageCandidate(n)) return n;
  }
  return null;
}

/** 파이프 패턴: 교재 푸터 (예: "일반사무 (2) | 75", "30 | 정답 및 해설") */
function hasPipePattern(text: string): boolean {
  return /\|\s*\d{1,4}\b/.test(text) || /\d{1,4}\s*\|/.test(text);
}

function isStandaloneNumber(text: string): boolean {
  return /^\s*\d{1,4}\s*$/.test(text.trim());
}

/** 블록을 점수로 정렬 (파이프 > 단독숫자 > 기타), 동률 시 x 내림차순 */
function sortBlocksByPageLikelihood(blocks: OcrBlock[]): void {
  blocks.sort((a, b) => {
    const aScore = hasPipePattern(a.text) ? 2 : isStandaloneNumber(a.text) ? 1 : 0;
    const bScore = hasPipePattern(b.text) ? 2 : isStandaloneNumber(b.text) ? 1 : 0;
    if (bScore !== aScore) return bScore - aScore;
    return b.xCenter - a.xCenter;
  });
}

/** 단일 영역 블록에서 첫 번째 유효 숫자 추출 */
function extractFirstFromBlocks(blocks: OcrBlock[]): number | null {
  for (const block of blocks) {
    const n = extractNumberFromText(block.text);
    if (n !== null) return n;
  }
  return null;
}

/**
 * 좌표 기반: 하단 좌·우·가운데 영역의 블록에서 페이지 번호 추출.
 * 스프레드 이미지: 왼쪽(좌측 하단), 오른쪽(우측 하단) 각각 추출.
 * 단일 페이지: 가운데 하단 "- 42 -" 등도 인식.
 * 반환: { left, right, center }
 */
export function extractPageNumberFromBlocks(
  blocks: OcrBlock[]
): { left: number | null; right: number | null; center: number | null } {
  if (!blocks?.length) return { left: null, right: null, center: null };

  const bottomBlocks = blocks.filter((b) => b.yCenter >= BOTTOM_Y_THRESHOLD);
  if (bottomBlocks.length === 0)
    return { left: null, right: null, center: null };

  const leftBlocks = bottomBlocks.filter((b) => b.xCenter < LEFT_X_MAX);
  const rightBlocks = bottomBlocks.filter((b) => b.xCenter > RIGHT_X_MIN);
  const centerBlocks = bottomBlocks.filter(
    (b) => b.xCenter >= CENTER_LEFT_X && b.xCenter <= CENTER_RIGHT_X
  );

  sortBlocksByPageLikelihood(leftBlocks);
  sortBlocksByPageLikelihood(rightBlocks);
  sortBlocksByPageLikelihood(centerBlocks);

  const left = extractFirstFromBlocks(leftBlocks);
  const right = extractFirstFromBlocks(rightBlocks);
  const center = extractFirstFromBlocks(centerBlocks);

  return { left, right, center };
}

/**
 * OCR 텍스트에서 페이지 번호 추출 (텍스트 기반).
 * 단독 숫자/명시적 패턴 우선, 연도 제외, fallback은 마지막 숫자(연도 제외).
 */
export function extractPageNumberFromOcrText(text: string): number | null {
  if (!text || typeof text !== "string") return null;

  const trimmed = text.trim();
  if (!trimmed) return null;

  const lines = trimmed.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length === 0) return null;

  const lastLines = lines.slice(-LAST_LINES_COUNT);

  // 1) 단독 숫자 줄 우선 (한 줄에 숫자만 있으면 페이지 번호일 가능성 높음)
  for (const line of lastLines) {
    const m = line.match(STANDALONE_NUMBER_LINE);
    if (m) {
      const n = parseInt(m[1], 10);
      if (isValidPageCandidate(n)) return n;
    }
  }

  // 2) p. 42, page 42 패턴
  const lastLinesText = lastLines.join("\n");
  const pagePrefixMatch = lastLinesText.match(PAGE_PREFIX_PATTERN);
  if (pagePrefixMatch) {
    const lastMatch = pagePrefixMatch[pagePrefixMatch.length - 1];
    const numMatch = lastMatch.match(/(\d{1,4})/);
    if (numMatch) {
      const n = parseInt(numMatch[1], 10);
      if (isValidPageCandidate(n)) return n;
    }
  }

  // 3) - 42 - 패턴
  const dashMatch = lastLinesText.match(DASH_NUMBER_PATTERN);
  if (dashMatch) {
    const n = parseInt(dashMatch[1], 10);
    if (isValidPageCandidate(n)) return n;
  }

  // 4) 숫자 | 텍스트, 텍스트 | 숫자 패턴 (교재 푸터: "30 | 정답 및 해설", "차례 | 31")
  const pipeNumberMatches = [
    ...lastLinesText.matchAll(NUMBER_PIPE_PREFIX),
    ...lastLinesText.matchAll(PIPE_NUMBER_SUFFIX),
  ];
  if (pipeNumberMatches.length > 0) {
    const lastPipeMatch = pipeNumberMatches[pipeNumberMatches.length - 1];
    const n = parseInt(lastPipeMatch[1], 10);
    if (isValidPageCandidate(n)) return n;
  }

  // 5) fallback: 마지막 5줄에서 숫자 추출, 연도 제외한 마지막 매칭
  const genericRegex = /\b(\d{1,4})\b/g;
  const matches = [...lastLinesText.matchAll(genericRegex)];
  const candidates = matches
    .map((m) => parseInt(m[1], 10))
    .filter(isValidPageCandidate);

  if (candidates.length === 0) return null;
  return candidates[candidates.length - 1];
}
