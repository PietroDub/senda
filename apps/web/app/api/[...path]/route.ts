import { NextRequest, NextResponse } from 'next/server';
import { apiFetch } from '@/lib/api';
import { getSessionToken, SESSION_COOKIE, setSessionCookie } from '@/lib/session';

type RouteContext = { params: Promise<{ path: string[] }> };

async function forward(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const resource = path[0];

  if (resource === 'auth') {
    if (path.length !== 2)
      return NextResponse.json({ message: 'Rota não encontrada.' }, { status: 404 });
    const action = path[1];
    if (action === 'logout' && request.method === 'POST') {
      const response = NextResponse.json({ ok: true });
      response.cookies.set(SESSION_COOKIE, '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
      });
      return response;
    }
    if ((action === 'login' || action === 'register') && request.method === 'POST') {
      const upstream = await apiFetch(`/auth/${action}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: await request.text(),
      });
      const payload = await upstream.json().catch(() => null);
      if (!upstream.ok) return NextResponse.json(payload, { status: upstream.status });
      return setSessionCookie(NextResponse.json({ user: payload.user }), payload.accessToken);
    }
    if (action === 'session' && request.method === 'GET') {
      const token = await getSessionToken();
      if (!token) return NextResponse.json({ message: 'Não autenticado.' }, { status: 401 });
      const upstream = await apiFetch('/auth/session', {
        headers: { authorization: `Bearer ${token}` },
      });
      return NextResponse.json(await upstream.json().catch(() => null), {
        status: upstream.status,
      });
    }
    return NextResponse.json({ message: 'Rota não encontrada.' }, { status: 404 });
  }

  if (
    resource === 'session-actions' &&
    path.length === 2 &&
    ['GET', 'POST'].includes(request.method)
  ) {
    const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    const upstream = await apiFetch(`/session-actions/${encodeURIComponent(path[1])}`, {
      method: request.method,
      headers: clientIp ? { 'x-senda-client-ip': clientIp } : undefined,
    });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }

  if (!['patients', 'sessions'].includes(resource) || path.length > 2) {
    return NextResponse.json({ message: 'Rota não encontrada.' }, { status: 404 });
  }
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ message: 'Autenticação obrigatória.' }, { status: 401 });

  const headers: Record<string, string> = { authorization: `Bearer ${token}` };
  let body: string | undefined;
  if (request.method === 'POST' || request.method === 'PATCH') {
    headers['content-type'] = 'application/json';
    body = await request.text();
  }
  const upstream = await apiFetch(`/${path.map(encodeURIComponent).join('/')}`, {
    method: request.method,
    headers,
    body,
  });
  return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const DELETE = forward;
