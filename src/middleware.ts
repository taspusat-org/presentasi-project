import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  createSessionCookieValue,
  isTokenProtectionEnabled,
  isValidToken,
  verifySessionCookieValue,
} from "@/lib/auth";

export async function middleware(request: NextRequest) {
  if (!isTokenProtectionEnabled()) {
    return NextResponse.next();
  }

  const { pathname, searchParams } = request.nextUrl;

  // Izinkan halaman input token & endpoint autentikasi
  if (pathname === "/akses" || pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  // 1. Cek magic link ?token=...
  const queryToken = searchParams.get("token");
  if (queryToken) {
    if (isValidToken(queryToken)) {
      const cleanUrl = request.nextUrl.clone();
      cleanUrl.searchParams.delete("token");

      const response = NextResponse.redirect(cleanUrl);
      const sessionValue = await createSessionCookieValue();
      response.cookies.set(ACCESS_COOKIE_NAME, sessionValue, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: SESSION_MAX_AGE_SECONDS,
      });
      return response;
    }

    // Token di query salah -> arahkan ke halaman /akses dengan pesan error
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/akses";
    loginUrl.search = "";
    loginUrl.searchParams.set("error", "invalid");
    return NextResponse.redirect(loginUrl);
  }

  // 2. Cek cookie sesi
  const sessionCookie = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const isAuthed = await verifySessionCookieValue(sessionCookie);
  if (isAuthed) {
    return NextResponse.next();
  }

  // 3. Blokir akses langsung ke file HTML mentah atau API tanpa sesi
  if (pathname.startsWith("/presentations/") || pathname.startsWith("/api/")) {
    return new NextResponse("Unauthorized: Token akses diperlukan.", {
      status: 401,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  // 4. Redirect halaman biasa ke /akses
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/akses";
  loginUrl.search = "";
  if (pathname !== "/") {
    loginUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
  }
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
