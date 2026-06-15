import { NextResponse } from "next/server";
import { createOAuthState, naverCookies } from "../../../../../lib/naver-session";

export const runtime = "nodejs";

const getRedirectUri = (origin: string) =>
  process.env.NAVER_REDIRECT_URI || `${origin}/api/auth/naver/callback`;

export async function GET(request: Request) {
  const clientId = process.env.NAVER_CLIENT_ID;

  if (!clientId) {
    return NextResponse.json({ error: "NAVER_CLIENT_ID is missing." }, { status: 500 });
  }

  const url = new URL(request.url);
  const state = createOAuthState();
  const authorizeUrl = new URL("https://nid.naver.com/oauth2.0/authorize");

  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("client_id", clientId);
  authorizeUrl.searchParams.set("redirect_uri", getRedirectUri(url.origin));
  authorizeUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set(naverCookies.state, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: url.protocol === "https:",
    maxAge: 60 * 10,
    path: "/",
  });

  return response;
}
