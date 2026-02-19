/**
 * @file page.tsx
 * @description BookVoice 홈(랜딩) 페이지
 *
 * 기능은 그대로 유지하면서(Notion 제품 페이지 레이아웃 참고) 디자인만 개선합니다.
 * - 히어로: 제품 가치 제안 + CTA
 * - 사용 흐름: 로그인 → 새 책 만들기 → 업로드(OCR/QR) → QR 스캔 후 문장 클릭 음성 재생
 * - 기능 카드/FAQ: 핵심 기능을 요약해 전달
 *
 * @dependencies
 * - components/layout/container
 */
import { Container } from "@/components/layout/container";

export default function HomePage() {
  return (
    <div className="bg-[var(--background)]">
      {/* Hero */}
      <section className="border-b">
        <Container className="py-16 md:py-24">
          <div className="grid gap-10 md:grid-cols-2 md:items-center">
            <div className="space-y-5">
              <p className="text-sm text-[var(--muted-foreground)]">
                개인 학습용 QR · 음성 학습
              </p>
              <div className="space-y-3">
                <div className="text-xs font-medium text-[var(--muted-foreground)]">
                  종이책은 그대로, 반복 청취는 더 쉽게
                </div>
                <h1 className="text-4xl font-semibold tracking-tight md:text-4.8xl">
                  BookVoice
                  <span className="block text-[var(--muted-foreground)]">
                    종이책 그대로,<br/> 영어 듣기 학습을 만듭니다
                  </span>
                </h1>
              </div>

              <div className="grid gap-3 rounded-2xl border bg-[var(--card)] p-5">
                <div className="grid gap-1">
                  <div className="text-xs font-semibold text-[var(--muted-foreground)]">
                    무엇을
                  </div>
                  <div className="text-sm font-medium">
                    종이책 그대로 사용하는 영어 듣기 학습
                  </div>
                </div>
                <div className="grid gap-1">
                  <div className="text-xs font-semibold text-[var(--muted-foreground)]">
                    어떻게
                  </div>
                  <div className="text-sm">
                    집에 있는 영어책 페이지를 연결해 필요한 문장만 반복 청취합니다.
                  </div>
                </div>
                <div className="grid gap-1">
                  <div className="text-xs font-semibold text-[var(--muted-foreground)]">
                    왜
                  </div>
                  <div className="text-sm">
                    불필요한 교재 구매 없이 효율적인 학습이 가능합니다.
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <a
                  href="/books"
                  className="inline-flex items-center justify-center rounded-md bg-[var(--foreground)] px-4 py-2 text-sm font-medium text-[var(--background)] hover:opacity-90"
                >
                  시작하기
                </a>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center justify-center rounded-md border px-4 py-2 text-sm font-medium hover:bg-[var(--muted)]"
                >
                  어떻게 작동하나요?
                </a>
              </div>
            </div>

            {/* Illustration + one-line message (Notion-style) */}
            <div className="rounded-2xl border bg-[var(--card)] p-6 shadow-sm">
              <div className="space-y-4">
                <div className="rounded-2xl border bg-[var(--background)] p-4">
                  <img
                    src="/ChatGPT Image.png"
                    alt="펼쳐진 영어책, QR 코드, 음성 파형 일러스트 - 종이책에서 QR을 통해 음성으로 변환되는 과정"
                    className="h-auto w-full object-contain"
                  />
                </div>

                <div className="text-center">
                  <div className="text-sm font-medium tracking-tight">
                    종이책은 하나, 반복 청취는 무한
                  </div>
                  <div className="mt-1 text-xs text-[var(--muted-foreground)]">
                    책에 붙인 QR로 그 페이지를 다시 열고, 필요한 문장만 들을 수 있어요.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-b">
        <Container className="py-14 md:py-20">
          <div className="flex items-end justify-between gap-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-semibold tracking-tight">
                한 번 만들면, 다시 복습이 쉬워져요
              </h2>
              <p className="text-sm text-[var(--muted-foreground)]">
                업로드 → QR 생성 → 스캔 → 문장 클릭 재생까지 한 흐름으로.
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-4">
            {[
              { step: "01", title: "로그인", desc: "카카오/네이버로 접속" },
              { step: "02", title: "책 생성", desc: "책 제목 입력 후 저장" },
              {
                step: "03",
                title: "페이지 업로드",
                desc: "OCR·페이지번호 후보·QR 자동 생성",
              },
              {
                step: "04",
                title: "QR 학습",
                desc: "페이지를 열고 문장 클릭 → 음성 재생",
              },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl border bg-[var(--card)] p-5">
                <div className="text-xs text-[var(--muted-foreground)]">{item.step}</div>
                <div className="mt-2 text-sm font-medium">{item.title}</div>
                <div className="mt-2 text-sm text-[var(--muted-foreground)]">
                  {item.desc}
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Feature cards */}
      <section className="border-b">
        <Container className="py-14 md:py-20">
          <h2 className="text-2xl font-semibold tracking-tight">핵심 기능</h2>
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">
            학습에 필요한 것만 간결하게.
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {[
              {
                title: "여러 장 업로드",
                desc: "영어 책 사진을 여러 장 올리면 페이지 단위로 처리합니다.",
                icon: (
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-gray-700 dark:text-gray-300"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <path d="M3 9h18M9 3v18" />
                    <path d="M3 15h18M15 3v18" />
                  </svg>
                ),
              },
              {
                title: "OCR 텍스트 저장",
                desc: "각 이미지에서 문장을 추출해 목록으로 정리합니다.",
                icon: (
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-gray-700 dark:text-gray-300"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <path d="M14 2v6h6" />
                    <line x1="8" y1="13" x2="16" y2="13" />
                    <line x1="8" y1="17" x2="16" y2="17" />
                    <line x1="10" y1="9" x2="14" y2="9" />
                  </svg>
                ),
              },
              {
                title: "페이지 번호 자동 정렬",
                desc: "페이지 번호 후보를 찾고, 리스트를 번호 기준으로 보여줍니다.",
                icon: (
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-gray-700 dark:text-gray-300"
                  >
                    <line x1="8" y1="6" x2="21" y2="6" />
                    <line x1="8" y1="12" x2="21" y2="12" />
                    <line x1="8" y1="18" x2="21" y2="18" />
                    <line x1="3" y1="6" x2="3.01" y2="6" />
                    <line x1="3" y1="12" x2="3.01" y2="12" />
                    <line x1="3" y1="18" x2="3.01" y2="18" />
                  </svg>
                ),
              },
              {
                title: "QR 생성/다운로드",
                desc: "각 페이지에 붙일 QR을 만들고 다운로드/출력할 수 있어요.",
                icon: (
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-gray-700 dark:text-gray-300"
                  >
                    <rect x="3" y="3" width="5" height="5" />
                    <rect x="16" y="3" width="5" height="5" />
                    <rect x="3" y="16" width="5" height="5" />
                    <rect x="5" y="5" width="1" height="1" />
                    <rect x="18" y="5" width="1" height="1" />
                    <rect x="5" y="18" width="1" height="1" />
                    <rect x="11" y="11" width="2" height="2" />
                    <rect x="11" y="5" width="2" height="2" />
                    <rect x="11" y="17" width="2" height="2" />
                    <rect x="17" y="11" width="2" height="2" />
                    <rect x="5" y="11" width="1" height="1" />
                    <rect x="7" y="13" width="1" height="1" />
                    <rect x="9" y="15" width="1" height="1" />
                  </svg>
                ),
              },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border bg-[var(--card)] p-6">
                <div className="mb-3 flex items-center gap-3">
                  <div className="flex-shrink-0">{item.icon}</div>
                  <div className="text-sm font-medium">{item.title}</div>
                </div>
                <div className="text-sm text-[var(--muted-foreground)]">
                  {item.desc}
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* FAQ */}
      <section>
        <Container className="py-14 md:py-20">
          <h2 className="text-2xl font-semibold tracking-tight">자주 묻는 질문</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {[
             {
                q: "대상은 누구인가요?",
                a: "책으로 영어를 공부하는 개인 학습자를 위한 웹앱입니다.",
              },
              {
                q: "페이지 번호를 못 찾으면요?",
                a: "페이지 번호 후보 탐지가 실패하면 비워두고, 리스트에서 별도로 구분해 보여줄 수 있어요.",
              },
              {
                q: "QR은 언제 쓰나요?",
                a: "책 페이지에 붙여두면 나중에 스캔해서 같은 페이지를 바로 열 수 있어요.",
              },
              {
                q: "문장을 클릭하면 무엇이 되나요?",
                a: "선택한 문장이 음성으로 재생되어 발음을 빠르게 확인할 수 있어요.",
              },


            ].map((item) => (
              <div key={item.q} className="rounded-2xl border bg-[var(--card)] p-6">
                <div className="text-sm font-medium">{item.q}</div>
                <div className="mt-2 text-sm text-[var(--muted-foreground)]">{item.a}</div>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}

