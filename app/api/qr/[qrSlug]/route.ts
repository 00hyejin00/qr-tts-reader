/**
 * @file route.ts
 * @description GET /api/qr/[qrSlug] - QR 코드 PNG 이미지 생성 (인증 불필요)
 *
 * - qr_slug로 /p/[qrSlug] 페이지 URL 생성 후 QR 코드 PNG 반환
 * - Phase 6에서 /p/[qrSlug] 학습 화면 구현 예정
 *
 * @dependencies qrcode
 */
import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getBaseUrl(req: NextRequest): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (appUrl) return appUrl.replace(/\/$/, "");

  const vercelUrl = process.env.VERCEL_URL;
  if (vercelUrl) return `https://${vercelUrl}`;

  const host = req.headers.get("host");
  if (host) {
    const protocol = req.headers.get("x-forwarded-proto") ?? "http";
    return `${protocol}://${host}`;
  }

  return "http://localhost:3000";
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ qrSlug: string }> }
) {
  const { qrSlug } = await params;

  if (!qrSlug || !UUID_REGEX.test(qrSlug)) {
    return NextResponse.json(
      { error: "유효하지 않은 QR 식별자입니다." },
      { status: 404 }
    );
  }

  try {
    const baseUrl = getBaseUrl(req);
    const pageUrl = `${baseUrl}/p/${qrSlug}`;

    const pngBuffer = await QRCode.toBuffer(pageUrl, {
      type: "png",
      width: 300,
      margin: 2,
      errorCorrectionLevel: "M",
    });

    return new NextResponse(new Uint8Array(pngBuffer), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (e) {
    console.error("QR code generation error:", e);
    return NextResponse.json(
      { error: "QR 코드 생성 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
