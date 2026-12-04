import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE_NAME,
  createSessionCookie,
  isTokenProtectionEnabled,
  validateToken,
} from "@/lib/auth";

export async function POST(request: Request) {
  if (!isTokenProtectionEnabled()) {
    return NextResponse.json({ ok: true });
  }

  let body: { token?: unknown };
  try {
    body = (await request.json()) as { token?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const token = typeof body.token === "string" ? body.token : "";
  const result = validateToken(token);

  if (result.status === "expired") {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Token akses sudah kedaluwarsa (expired). Hubungi admin untuk token baru.",
      },
      { status: 401 }
    );
  }

  if (result.status !== "valid") {
    return NextResponse.json(
      { ok: false, error: "Token akses tidak valid. Periksa kembali kode Anda." },
      { status: 401 }
    );
  }

  const session = await createSessionCookie(result.entry);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ACCESS_COOKIE_NAME, session.value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: session.maxAge,
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ACCESS_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
