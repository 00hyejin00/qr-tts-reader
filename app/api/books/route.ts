// app/api/books/route.ts

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

/**
 * POST /api/books
 * body: { title: string }
 *
 * - 로그인 확인
 * - users 테이블에서 (provider + provider_user_id)로 user 찾기 (없으면 생성)
 * - books 테이블에 (title, user_id)로 새 책 추가
 * - 새 book.id를 JSON으로 반환
 */
export async function POST(req: NextRequest) {
  // 1) 세션 확인
  const session = await getServerSession(authOptions);

  const provider = (session?.user as any)?.provider as string | undefined;
  const providerUserId = (session?.user as any)?.provider_user_id as
    | string
    | undefined;

  if (!provider || !providerUserId) {
    return NextResponse.json(
      { error: "로그인되지 않았습니다." },
      { status: 401 }
    );
  }

  // 2) body에서 title 꺼내기
  const body = await req.json().catch(() => null);
  const titleRaw = body?.title;
  const title = typeof titleRaw === "string" ? titleRaw.trim() : "";

  if (!title) {
    return NextResponse.json(
      { error: "책 제목을 입력해 주세요." },
      { status: 400 }
    );
  }

  const name = session?.user?.name ?? null;
  const email = (session?.user as any)?.email ?? null;
  const avatarUrl = (session?.user as any)?.image ?? null;

  // 3) users 테이블에서 user 찾기 (없으면 생성)
  const { data: existingUser, error: userError } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("provider", provider)
    .eq("provider_user_id", providerUserId)
    .maybeSingle();

  if (userError) {
    console.error("create book / users query error", userError);
    return NextResponse.json(
      { error: "사용자 정보를 불러오는 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }

  let userId: string;

  if (!existingUser) {
    const { data: insertedUser, error: insertUserError } =
      await supabaseAdmin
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

    if (insertUserError || !insertedUser) {
      console.error("create book / users insert error", insertUserError);
      return NextResponse.json(
        { error: "사용자 정보를 저장하는 중 오류가 발생했습니다." },
        { status: 500 }
      );
    }

    userId = insertedUser.id;
  } else {
    userId = existingUser.id;
  }

  // 4) books 테이블에 새 책 추가
  const { data: newBook, error: bookInsertError } = await supabaseAdmin
    .from("books")
    .insert([{ title, user_id: userId }])
    .select("id, title, created_at")
    .single();

  if (bookInsertError || !newBook) {
    console.error("create book / books insert error", bookInsertError);
    return NextResponse.json(
      { error: "책을 생성하는 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }

  // 5) 새 책 정보 반환
  return NextResponse.json(newBook, { status: 201 });
}
