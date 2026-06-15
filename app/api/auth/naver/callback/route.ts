import { NextResponse } from "next/server";
import {
  createNaverSessionToken,
  createStableUserId,
  naverCookies,
  type NaverSessionUser,
} from "../../../../../lib/naver-session";

export const runtime = "nodejs";

type NaverTokenResponse = {
  access_token?: string;
  error?: string;
  error_description?: string;
};

type NaverProfileResponse = {
  response?: {
    id: string;
    email?: string;
    name?: string;
    nickname?: string;
    profile_image?: string;
  };
  message?: string;
};

const redirectWithError = (origin: string, message: string) => {
  const url = new URL("/", origin);
  url.searchParams.set("auth_error", message);
  return NextResponse.redirect(url);
};

export async function GET(request: Request) {
  const clientId = process.env.NAVER_CLIENT_ID;
  const clientSecret = process.env.NAVER_CLIENT_SECRET;
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const savedState = request.headers
    .get("cookie")
    ?.split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(`${naverCookies.state}=`))
    ?.split("=")[1];

  if (!clientId || !clientSecret) {
    return redirectWithError(url.origin, "naver_env_missing");
  }

  if (!code || !state || !savedState || state !== savedState) {
    return redirectWithError(url.origin, "naver_state_invalid");
  }

  const tokenParams = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: clientId,
    client_secret: clientSecret,
    code,
    state,
  });

  const tokenResponse = await fetch("https://nid.naver.com/oauth2.0/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: tokenParams,
  });
  const tokenData = (await tokenResponse.json()) as NaverTokenResponse;

  if (!tokenResponse.ok || !tokenData.access_token) {
    return redirectWithError(url.origin, tokenData.error || "naver_token_failed");
  }

  const profileResponse = await fetch("https://openapi.naver.com/v1/nid/me", {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
    },
  });
  const profileData = (await profileResponse.json()) as NaverProfileResponse;
  const profile = profileData.response;

  if (!profileResponse.ok || !profile?.id) {
    return redirectWithError(url.origin, profileData.message || "naver_profile_failed");
  }

  const user: NaverSessionUser = {
    id: createStableUserId(profile.id),
    provider: "naver",
    providerId: profile.id,
    email: profile.email || null,
    name: profile.name || profile.nickname || "네이버 사용자",
    avatar: profile.profile_image || null,
  };

  const response = NextResponse.redirect(new URL("/", url.origin));
  response.cookies.delete(naverCookies.state);
  response.cookies.set(naverCookies.session, createNaverSessionToken(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: url.protocol === "https:",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });

  return response;
}
