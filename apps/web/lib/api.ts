export interface Patient {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SessionStatus = 'SCHEDULED' | 'CONFIRMED' | 'CANCELLED' | 'RESCHEDULE_REQUESTED';

export interface PatientSession {
  id: string;
  patientId: string;
  patient: Patient;
  scheduledAt: string;
  status: SessionStatus;
  createdAt: string;
  updatedAt: string;
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const base =
    process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3333';
  return fetch(`${base}/api/v1${path}`, { ...init, cache: 'no-store' });
}

async function browserRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    ...init,
    cache: 'no-store',
    headers: { ...(init.body ? { 'content-type': 'application/json' } : {}), ...init.headers },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload?.message;
    throw new Error(
      Array.isArray(message)
        ? message.join(' ')
        : (message ?? 'Não foi possível concluir a solicitação.'),
    );
  }
  return payload as T;
}

export const authApi = {
  login: (input: { email: string; password: string }) =>
    browserRequest<{ user: { id: string; name: string; email: string } }>('auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  register: (input: { name: string; email: string; password: string }) =>
    browserRequest<{ user: { id: string; name: string; email: string } }>('auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  logout: () => browserRequest<{ ok: true }>('auth/logout', { method: 'POST' }),
  session: () =>
    browserRequest<{ user: { id: string; name: string; email: string } }>('auth/session'),
};

export const patientsApi = {
  list: () => browserRequest<Patient[]>('patients'),
  create: (input: { name: string; email: string; phone?: string }) =>
    browserRequest<Patient>('patients', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: string, input: { name?: string; email?: string; phone?: string | null }) =>
    browserRequest<Patient>(`patients/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  delete: (id: string) =>
    browserRequest<{ ok: true }>(`patients/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const sessionsApi = {
  list: () => browserRequest<PatientSession[]>('sessions'),
  create: (input: { patientId: string; scheduledAt: string }) =>
    browserRequest<PatientSession>('sessions', { method: 'POST', body: JSON.stringify(input) }),
  update: (
    id: string,
    input: { patientId?: string; scheduledAt?: string; status?: SessionStatus },
  ) =>
    browserRequest<PatientSession>(`sessions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  delete: (id: string) =>
    browserRequest<{ ok: true }>(`sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const sessionActionsApi = {
  preview: (token: string) =>
    browserRequest<{ action: string; title: string; message: string }>(
      `session-actions/${encodeURIComponent(token)}`,
    ),
  respond: (token: string) =>
    browserRequest<{ status: SessionStatus; message: string }>(
      `session-actions/${encodeURIComponent(token)}`,
      { method: 'POST' },
    ),
};
