import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  createSessionCookieValue,
  isTokenProtectionEnabled,
  isValidToken,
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
  if (!isValidToken(token)) {
    return NextResponse.json(
      { ok: false, error: "Token akses tidak valid. Periksa kembali kode Anda." },
      { status: 401 }
    );
  }

  const sessionValue = await createSessionCookieValue();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ACCESS_COOKIE_NAME, sessionValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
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
