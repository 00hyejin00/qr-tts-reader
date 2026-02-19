// app/api/pages/[pageId]/route.ts

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

/**
 * PATCH /api/pages/[pageId]
 * body: { page_number: number | null }
 */
export async function PATCH(
  req: NextRequest,
  {
    params,
  }: {
    // ✅ 이 환경에서는 params가 Promise 형태
    params: Promise<{ pageId: string }>;
  }
) {
  const { pageId } = await params;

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

  // 1) users.id
  const { data: userRow, error: userError } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("provider", provider)
    .eq("provider_user_id", providerUserId)
    .maybeSingle();

  if (userError || !userRow) {
    console.error("PATCH /api/pages user error", { userError, userRow });
    return NextResponse.json(
      { error: "사용자 정보를 불러오는 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }

  const userId = userRow.id;

  // 2) page + book 확인
  const { data: page, error: pageError } = await supabaseAdmin
    .from("pages")
    .select("id, book_id")
    .eq("id", pageId)
    .maybeSingle();

  if (pageError || !page) {
    console.error("PATCH /api/pages page error", { pageError, pageId, page });
    return NextResponse.json(
      { error: "페이지 정보를 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  const { data: book, error: bookError } = await supabaseAdmin
    .from("books")
    .select("id")
    .eq("id", page.book_id)
    .eq("user_id", userId)
    .maybeSingle();

  if (bookError || !book) {
    console.error("PATCH /api/pages book error", {
      bookError,
      book,
      userId,
      page,
    });
    return NextResponse.json(
      { error: "해당 페이지에 대한 권한이 없습니다." },
      { status: 403 }
    );
  }

  // 3) body 파싱
  const body = await req.json();
  const raw = body.page_number;

  let pageNumber: number | null = null;
  if (raw === null || raw === "" || typeof raw === "undefined") {
    pageNumber = null;
  } else if (typeof raw === "number") {
    pageNumber = Number.isNaN(raw) ? null : raw;
  } else if (typeof raw === "string") {
    const parsed = Number(raw);
    pageNumber = Number.isNaN(parsed) ? null : parsed;
  }

  // 4) 업데이트
  const { data: updated, error: updateError } = await supabaseAdmin
    .from("pages")
    .update({ page_number: pageNumber })
    .eq("id", pageId)
    .select("id, page_number")
    .single();

  console.log("PATCH /api/pages result", {
    pageId,
    pageNumber,
    updated,
    updateError,
  });

  if (updateError || !updated) {
    return NextResponse.json(
      { error: "페이지 번호를 수정하는 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }

  return NextResponse.json(updated, { status: 200 });
}
