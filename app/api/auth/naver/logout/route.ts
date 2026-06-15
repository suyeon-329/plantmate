import { NextResponse } from "next/server";
import { naverCookies } from "../../../../../lib/naver-session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const url = new URL(request.url);
  const response = NextResponse.json({ ok: true });

  response.cookies.delete(naverCookies.session);
  response.cookies.set(naverCookies.session, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: url.protocol === "https:",
    maxAge: 0,
    path: "/",
  });

  return response;
}
