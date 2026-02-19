// app/api/books/[bookId]/pages/route.ts

import { NextRequest, NextResponse } from "next/server";

const PAGE_IMAGES_BUCKET = "page-images";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { ocrImage } from "@/lib/ocr";
import {
  extractPageNumberFromBlocks,
  extractPageNumberFromOcrText,
} from "@/lib/ocr/extract-page-number";

/**
 * DELETE /api/books/[bookId]/pages
 * body: { pageIds: string[] }
 * - 선택된 페이지 일괄 삭제
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params;

  const session = await getServerSession(authOptions);
  const provider = (session?.user as { provider?: string })?.provider;
  const providerUserId = (session?.user as { provider_user_id?: string })
    ?.provider_user_id;

  if (!provider || !providerUserId) {
    return NextResponse.json(
      { error: "로그인되지 않았습니다." },
      { status: 401 }
    );
  }

  const { data: userRow, error: userError } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("provider", provider)
    .eq("provider_user_id", providerUserId)
    .maybeSingle();

  if (userError || !userRow) {
    return NextResponse.json(
      { error: "사용자 정보를 불러오는 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }

  const { data: book, error: bookError } = await supabaseAdmin
    .from("books")
    .select("id")
    .eq("id", bookId)
    .eq("user_id", userRow.id)
    .maybeSingle();

  if (bookError || !book) {
    return NextResponse.json(
      { error: "책을 찾을 수 없거나 권한이 없습니다." },
      { status: 404 }
    );
  }

  let body: { pageIds?: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "요청 본문을 파싱할 수 없습니다." },
      { status: 400 }
    );
  }

  const pageIds = body.pageIds;
  if (!Array.isArray(pageIds) || pageIds.length === 0) {
    return NextResponse.json(
      { error: "삭제할 페이지 ID가 필요합니다." },
      { status: 400 }
    );
  }

  // Storage 파일 삭제 (실패 시 로그만, DB 삭제는 계속 진행)
  const { data: pagesToDelete } = await supabaseAdmin
    .from("pages")
    .select("image_url")
    .eq("book_id", bookId)
    .in("id", pageIds);

  const pathsToRemove: string[] = [];
  const prefix = `${PAGE_IMAGES_BUCKET}/`;
  for (const row of pagesToDelete ?? []) {
    const url = row?.image_url;
    if (typeof url === "string" && url.includes(prefix)) {
      const path = url.split(prefix)[1]?.split("?")[0]?.trim();
      if (path) pathsToRemove.push(path);
    }
  }
  if (pathsToRemove.length > 0) {
    const { error: storageError } = await supabaseAdmin.storage
      .from(PAGE_IMAGES_BUCKET)
      .remove(pathsToRemove);
    if (storageError) {
      console.error("Supabase storage remove error:", storageError);
    }
  }

  const { error: deleteError } = await supabaseAdmin
    .from("pages")
    .delete()
    .eq("book_id", bookId)
    .in("id", pageIds);

  if (deleteError) {
    console.error("Supabase pages delete error:", deleteError);
    return NextResponse.json(
      { error: "페이지 삭제 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}

/**
 * POST /api/books/[bookId]/pages
 *
 * - 로그인 유저 확인
 * - bookId가 로그인 유저의 책인지 확인
 * - formData 에서 파일(file) 받고
 * - Supabase Storage(page-images 버킷)에 업로드
 * - OCR 호출 → ocr_text 저장, page_number 추출 (formData > 파일명 > OCR 순)
 * - pages 테이블에 rows 추가
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  // ✅ App Router에서 params는 Promise라서 await 필요
  const { bookId } = await params;

  // 1) 세션 확인 (로그인 여부)
  const session = await getServerSession(authOptions);

  const provider = (session?.user as { provider?: string })?.provider;
  const providerUserId = (session?.user as { provider_user_id?: string })
    ?.provider_user_id;

  if (!provider || !providerUserId) {
    console.error("[Upload] Session failed: provider or provider_user_id missing", {
      hasProvider: !!provider,
      hasProviderUserId: !!providerUserId,
    });
    return NextResponse.json(
      { error: "로그인되지 않았습니다." },
      { status: 401 }
    );
  }

  const name = session?.user?.name ?? null;
  const email = (session?.user as { email?: string })?.email ?? null;
  const avatarUrl = (session?.user as { image?: string })?.image ?? null;

  // 2) Supabase users 테이블에서 user.id 찾기 (없으면 생성)
  const { data: userRow, error: userError } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("provider", provider)
    .eq("provider_user_id", providerUserId)
    .maybeSingle();

  if (userError) {
    console.error("[Upload] Users query failed:", {
      message: userError.message,
      code: (userError as { code?: string }).code,
    });
    return NextResponse.json(
      { error: "사용자 정보를 불러오는 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }

  let userId: string;

  if (!userRow) {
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
      console.error("[Upload] Users insert failed:", {
        message: insertError?.message,
        code: (insertError as { code?: string })?.code,
      });
      return NextResponse.json(
        { error: "사용자 정보를 저장하는 중 오류가 발생했습니다." },
        { status: 500 }
      );
    }

    userId = insertedUser.id;
  } else {
    userId = userRow.id;
  }

  // 3) 이 사용자의 책인지 확인 (보안)
  const { data: book, error: bookError } = await supabaseAdmin
    .from("books")
    .select("id")
    .eq("id", bookId)
    .eq("user_id", userId)
    .maybeSingle();

  if (bookError) {
    console.error("[Upload] Books query failed:", {
      message: bookError.message,
      code: (bookError as { code?: string }).code,
    });
    return NextResponse.json(
      { error: "책 정보를 확인하는 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }

  if (!book) {
    console.error("[Upload] Book not found or no permission:", { bookId, userId });
    return NextResponse.json(
      { error: "책을 찾을 수 없거나 권한이 없습니다." },
      { status: 404 }
    );
  }

  // 4) formData 에서 파일 꺼내기
  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const rawPageNumber = formData.get("page_number");

  let pageNumber: number | null = null;

  // 4-1) formData로 직접 넘어온 page_number 먼저 사용
  if (typeof rawPageNumber === "string" && rawPageNumber.trim() !== "") {
    const parsed = Number(rawPageNumber);
    if (!Number.isNaN(parsed)) {
      pageNumber = parsed;
    }
  }

  // 4-2) 아직도 pageNumber가 null이면, 파일 이름에서 숫자 추출해보기
  // 예: "day01.jpg" -> 1, "page_10.png" -> 10
  if (pageNumber === null && file?.name) {
    const matches = file.name.match(/(\d+)/g);
    if (matches && matches.length > 0) {
      const last = matches[matches.length - 1];
      const parsedFromName = Number(last);
      if (!Number.isNaN(parsedFromName)) {
        pageNumber = parsedFromName;
      }
    }
  }

  if (!file) {
    console.error("[Upload] File missing in formData");
    return NextResponse.json(
      { error: "file 필드에 이미지 파일이 필요합니다." },
      { status: 400 }
    );
  }

  // 5) Supabase Storage 에 업로드
  try {
    const bucket = PAGE_IMAGES_BUCKET;

    // 파일 이름 구성 (bookId 기준 폴더 안에 저장)
    const ext = file.name.split(".").pop();
    const uniqueId = crypto.randomUUID();
    const path = `book_${bookId}/pages/${uniqueId}.${ext ?? "jpg"}`;

    // upload
    const { error: uploadError } = await supabaseAdmin.storage
      .from(bucket)
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      const msg = String(uploadError.message ?? "").toLowerCase();
      const errName = (uploadError as { name?: string }).name;
      console.error("[Upload] Storage failed:", {
        message: uploadError.message,
        name: errName,
      });

      let userMessage: string;
      if (msg.includes("bucket") || msg.includes("not found") || msg.includes("does not exist")) {
        userMessage = "저장소 버킷이 없습니다. 관리자에게 문의하세요.";
      } else if (msg.includes("size") || msg.includes("limit") || msg.includes("larger")) {
        userMessage = "파일 크기가 5MB를 초과했습니다. 더 작은 이미지를 사용해 주세요.";
      } else if (msg.includes("mime") || msg.includes("type") || msg.includes("format")) {
        userMessage = "지원 형식: JPEG, PNG, WebP만 가능합니다.";
      } else {
        userMessage = "이미지 저장 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.";
      }

      return NextResponse.json(
        { error: userMessage },
        { status: 500 }
      );
    }

    // public URL 얻기
    const {
      data: { publicUrl },
    } = supabaseAdmin.storage.from(bucket).getPublicUrl(path);

    // 5-1) OCR 호출 (실패 시 ocr_text=null로 계속 진행)
    let ocrText: string | null = null;
    try {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const { text, blocks } = await ocrImage(buffer);
      ocrText = text?.trim() || null;

      // 5-2) OCR 기반 페이지 번호 추출 (formData/파일명 없을 때만)
      // 스프레드: min(left, right)만 저장. 단일: center ?? left ?? right
      if (pageNumber === null && (ocrText || blocks?.length)) {
        if (blocks?.length) {
          try {
            const { left, right, center } =
              extractPageNumberFromBlocks(blocks);
            if (
              left != null &&
              right != null &&
              left !== right
            ) {
              pageNumber = Math.min(left, right);
            } else {
              pageNumber = center ?? left ?? right ?? null;
            }
          } catch {
            if (ocrText) pageNumber = extractPageNumberFromOcrText(ocrText);
          }
        }
        if (pageNumber === null && ocrText) {
          pageNumber = extractPageNumberFromOcrText(ocrText);
        }
      }
    } catch (ocrErr) {
      console.error("OCR processing error (continuing with null):", ocrErr);
    }

    // 6) pages 테이블에 row 추가
    const qrSlug = crypto.randomUUID();

    const { data: newPage, error: pageInsertError } = await supabaseAdmin
      .from("pages")
      .insert([
        {
          book_id: bookId,
          page_number: pageNumber,
          image_url: publicUrl,
          ocr_text: ocrText,
          qr_slug: qrSlug,
        },
      ])
      .select("id, page_number, image_url, qr_slug, created_at")
      .single();

    if (pageInsertError || !newPage) {
      console.error("[Upload] Pages insert failed:", {
        message: pageInsertError?.message,
        code: (pageInsertError as { code?: string })?.code,
      });
      return NextResponse.json(
        { error: "페이지 정보를 저장하는 중 오류가 발생했습니다." },
        { status: 500 }
      );
    }

    // 7) 성공 응답
    return NextResponse.json(newPage, { status: 201 });
  } catch (e) {
    console.error("[Upload] Unexpected error:", e);
    return NextResponse.json(
      { error: "알 수 없는 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
