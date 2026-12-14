import { redirect } from 'next/navigation';
import { AppSidebar } from '@/components/app-sidebar';
import { SessionManager } from '@/components/session-manager';
import { apiFetch, Patient, PatientSession } from '@/lib/api';
import { requireUser } from '@/lib/server-session';

export default async function SessionsPage() {
  const { user, token } = await requireUser();
  const headers = { authorization: `Bearer ${token}` };
  const [patientsResponse, sessionsResponse] = await Promise.all([
    apiFetch('/patients', { headers }),
    apiFetch('/sessions', { headers }),
  ]);
  if (!patientsResponse.ok || !sessionsResponse.ok) redirect('/login');
  const [patients, sessions]: [Patient[], PatientSession[]] = await Promise.all([
    patientsResponse.json(),
    sessionsResponse.json(),
  ]);

  return (
    <main className="workspace-shell">
      <AppSidebar userName={user.name} active="sessions" />
      <section className="workspace-main">
        <header className="dashboard-top">
          <span>BORNELLO&nbsp; / &nbsp;CONSULTAS</span>
          <div>
            <span className="top-dot" /> AGENDA PRIVADA
          </div>
        </header>
        <div className="workspace-content">
          <span className="eyebrow">
            <span className="eyebrow-line" /> AGENDA DE ATENDIMENTOS
          </span>
          <div className="workspace-title-row">
            <div>
              <h1>
                Consultas<span className="brand-dot">.</span>
              </h1>
              <p>Acompanhe os horários e as respostas dos pacientes.</p>
            </div>
            <span className="page-index">
              02 <i>/</i> 02
            </span>
          </div>
          <SessionManager initialPatients={patients} initialSessions={sessions} />
          <footer className="dashboard-footer">
            <span>
              AGENDA VISÍVEL SOMENTE PARA VOCÊ <i>✳</i>
            </span>
            <span>LEMBRETES ENVIADOS 24H ANTES.</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
