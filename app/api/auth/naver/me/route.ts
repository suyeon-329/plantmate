import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { naverCookies, parseNaverSessionToken } from "../../../../../lib/naver-session";

export const runtime = "nodejs";

export async function GET() {
  const cookieStore = await cookies();
  const user = parseNaverSessionToken(cookieStore.get(naverCookies.session)?.value);

  return NextResponse.json({ user });
}
