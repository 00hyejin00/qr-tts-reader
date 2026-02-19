/**
 * @file LearnClient.tsx
 * @description 학습 화면 클라이언트 컴포넌트
 *
 * 페이지 이미지 표시, OCR 텍스트(문장 단위 클릭), TTS 재생.
 * Web Speech API 사용. 이미지/텍스트/TTS 오류 대비 포함.
 *
 * @dependencies Container (layout)
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Container } from "@/components/layout/container";
import { Volume2, AlertCircle } from "lucide-react";

interface LearnClientProps {
  imageUrl: string | null;
  pageNumber: number | null;
  sentences: string[];
}

function useTts() {
  const [error, setError] = useState<string | null>(null);

  const speak = useCallback(
    (text: string, onEnd?: () => void, lang = "en-US") => {
      setError(null);
      if (!("speechSynthesis" in window)) {
        setError("이 브라우저는 음성 재생을 지원하지 않습니다.");
        return;
      }
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.onerror = () => {
        setError("음성 재생에 실패했습니다.");
        console.error("[TTS] utterance error");
        onEnd?.();
      };
      u.onend = () => onEnd?.();
      window.speechSynthesis.speak(u);
    },
    []
  );

  const cancel = useCallback(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setError(null);
    }
  }, []);

  return { speak, cancel, error };
}

export default function LearnClient({
  imageUrl,
  pageNumber,
  sentences,
}: LearnClientProps) {
  const { speak, cancel, error: ttsError } = useTts();
  const [imageError, setImageError] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);

  const handleSentenceClick = (sentence: string, index: number) => {
    cancel();
    setSpeakingIndex(index);
    speak(sentence, () => setSpeakingIndex(null));
  };

  const [ttsSupported, setTtsSupported] = useState<boolean | null>(null);
  useEffect(() => {
    setTtsSupported("speechSynthesis" in window);
  }, []);

  const hasImage = imageUrl && imageUrl.trim() && !imageError;
  const hasSentences = sentences.length > 0;

  return (
    <Container className="py-8">
      <div className="space-y-6">
        {/* 헤더: 페이지 번호 */}
        {pageNumber != null && (
          <h1 className="text-xl font-medium text-muted-foreground">
            페이지 {pageNumber}
          </h1>
        )}

        {/* 이미지 */}
        {hasImage && (
          <div className="relative aspect-[3/4] max-h-[60vh] w-full overflow-hidden rounded-lg border border-border bg-muted">
            <Image
              src={imageUrl!}
              alt={`페이지 ${pageNumber ?? ""} 이미지`}
              fill
              className="object-contain"
              onError={() => setImageError(true)}
              unoptimized
            />
          </div>
        )}
        {imageUrl && imageUrl.trim() && imageError && (
          <div
            className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-4 py-3 text-muted-foreground"
            role="alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>이미지를 불러올 수 없습니다.</span>
          </div>
        )}

        {/* OCR 텍스트: 문장 목록 */}
        <section aria-label="문장 목록">
          {!hasSentences ? (
            <div
              className="rounded-lg border border-border bg-muted/50 px-4 py-3 text-muted-foreground"
              role="status"
            >
              텍스트를 추출하지 못했습니다.
            </div>
          ) : ttsSupported === false ? (
            <div
              className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
              role="alert"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              이 브라우저는 음성 재생을 지원하지 않습니다.
            </div>
          ) : (
            <>
              <p className="mb-2 text-sm text-muted-foreground">
                문장을 클릭하면 읽어 줍니다.
              </p>
              <ul className="space-y-2">
                {sentences.map((sentence, index) => (
                  <li key={index}>
                    <button
                      type="button"
                      onClick={() => handleSentenceClick(sentence, index)}
                      className={`w-full rounded-lg border px-4 py-3 text-left transition-colors hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        speakingIndex === index
                          ? "border-ring bg-muted"
                          : "border-border"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {speakingIndex === index && (
                          <Volume2 className="h-4 w-4 shrink-0 animate-pulse text-ring" />
                        )}
                        {sentence}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {ttsError && (
                <div
                  className="mt-2 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
                  role="alert"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {ttsError}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </Container>
  );
}
