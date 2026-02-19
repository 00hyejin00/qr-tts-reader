// app/books/page.tsx

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { NewBookButton } from "./_components/NewBookButton";

interface Book {
  id: string;
  title: string;
  created_at: string;
}

export default async function BooksPage() {
  // 1. 세션 확인
  const session = await getServerSession(authOptions);

  const provider = (session?.user as any)?.provider as string | undefined;
  const providerUserId = (session?.user as any)?.provider_user_id as
    | string
    | undefined;

  if (!provider || !providerUserId) {
    redirect("/api/auth/signin?callbackUrl=/books");
  }

  const name = session?.user?.name ?? null;
  const email = (session?.user as any)?.email ?? null;
  const avatarUrl = (session?.user as any)?.image ?? null;

  // 2. users 테이블에서 현재 사용자 찾기
  const { data: userRow, error: userError } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("provider", provider)
    .eq("provider_user_id", providerUserId)
    .maybeSingle();

  if (userError) {
    console.error("Supabase users query error:", userError);
  }

  let userId: string;

  if (!userRow) {
    // 없으면 새로 생성
    const { data: insertedUser, error: insertError } = await supabaseAdmin
      .from("users")
      .insert([
        {
          provider,
          provider_user_id: providerUserId,
          name,
          email,
          avatar_url: avatarUrl,
        },
      ])
      .select("id")
      .single();

    if (insertError || !insertedUser) {
      console.error("Supabase users insert error:", insertError);
      return (
        <div className="bg-slate-50 min-h-[calc(100vh-3.5rem)]">
          <div className="mx-auto max-w-5xl px-6 py-10">
            <h1 className="mb-3 text-2xl font-bold">내 책</h1>
            <p className="text-sm text-[var(--muted-foreground)]">
              사용자 정보를 불러오는 중 오류가 발생했습니다. 잠시 후 다시
              시도해 주세요.
            </p>
          </div>
        </div>
      );
    }

    userId = insertedUser.id;
  } else {
    userId = userRow.id;
  }

  // 3. books 테이블에서 해당 user_id의 책 목록 조회
  const { data: books, error: booksError } = await supabaseAdmin
    .from("books")
    .select("id, title, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (booksError) {
    console.error("Supabase books query error:", booksError);
  }

  const bookList: Book[] = books ?? [];

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-50 dark:bg-slate-900">
      <div className="flex justify-center">
        <div className="w-full max-w-4xl px-6 py-12">
          <header className="mb-10 flex items-center justify-between gap-6">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
                내 책
              </h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {bookList.length === 0
                  ? "아직 생성된 책이 없습니다."
                  : `총 ${bookList.length}권의 책`}
              </p>
            </div>
            <NewBookButton />
          </header>
  
          {bookList.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-8 py-16 text-center shadow-sm">
              <p className="mb-3 text-sm text-slate-500">
                아직 만든 책이 없습니다.
              </p>
              <p className="text-xs text-slate-400">
                오른쪽 위의 &quot;새 책 만들기&quot; 버튼을 눌러 첫 책을
                만들어 보세요.
              </p>
            </div>
          ) : (
            <main className="mt-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {bookList.map((book) => (
                  <a
                    key={book.id}
                    href={`/books/${book.id}`}
                    className="group rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-10 py-10 shadow-sm transition hover:border-blue-500 hover:shadow-md"
                  >
                    <h2 className="text-lg font-semibold tracking-tight text-[var(--foreground)]">
                      {book.title}
                    </h2>
                    <p className="mt-4 text-sm text-[var(--muted-foreground)]">
                      {formatDate(book.created_at)}
                    </p>
                  </a>
                ))}
              </div>
            </main>
          )}
        </div>
      </div>
    </div>
  );
  
  
}
