import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
export const SESSION_COOKIE = 'senda_session';
export async function getSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export function setSessionCookie(response: NextResponse, accessToken: string) {
  const maxAge = Number(process.env.JWT_EXPIRES_IN_SECONDS ?? 28_800);
  response.cookies.set(SESSION_COOKIE, accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge,
  });
  return response;
}
