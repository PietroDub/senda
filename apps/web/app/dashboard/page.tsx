import { AppSidebar } from '@/components/app-sidebar';
import { apiFetch, Patient, PatientSession } from '@/lib/api';
import { requireUser } from '@/lib/server-session';

export default async function DashboardPage() {
  const { user, token } = await requireUser();
  const headers = { authorization: `Bearer ${token}` };
  const [patientsResponse, sessionsResponse] = await Promise.all([
    apiFetch('/patients', { headers }),
    apiFetch('/sessions', { headers }),
  ]);
  const patients: Patient[] = patientsResponse.ok ? await patientsResponse.json() : [];
  const sessions: PatientSession[] = sessionsResponse.ok ? await sessionsResponse.json() : [];
  const upcomingSessions = sessions.filter(
    (session) => Date.parse(session.scheduledAt) >= Date.now() && session.status !== 'CANCELLED',
  );

  return (
    <main className="dashboard-shell">
      <AppSidebar userName={user.name} active="dashboard" />
      <section className="dashboard-main">
        <header className="dashboard-top">
          <span>CLÍNICA BORNELLO</span>
          <div>
            <span className="top-dot" /> DADOS PROTEGIDOS
          </div>
        </header>
        <div className="dashboard-content">
          <span className="eyebrow">
            <span className="eyebrow-line" /> PAINEL DA CLÍNICA
          </span>
          <h1>
            Olá, {user.name?.split(' ')[0] ?? 'bem-vindo(a)'}
            <span className="brand-dot">.</span>
          </h1>
          <p className="dashboard-lede">Consultas e pacientes organizados em um só lugar.</p>
          <div className="welcome-card">
            <div className="welcome-text">
              <span className="welcome-kicker">
                ORGANIZAÇÃO DA CLÍNICA <span>✳</span>
              </span>
              <h2>
                Uma rotina mais clara
                <br />
                para organizar as
                <br />
                <em>consultas.</em>
              </h2>
              <p>
                Cadastros e agendamentos da Clínica Bornello ficam reunidos em uma área protegida.
              </p>
              <a href="/sessions">
                Abrir agenda <span>↗</span>
              </a>
            </div>
            <div className="welcome-art">
              <div className="art-sun" />
              <div className="art-ring ring-a" />
              <div className="art-ring ring-b" />
              <div className="art-path" />
              <div className="art-leaf leaf-a">✳</div>
              <div className="art-leaf leaf-b">✦</div>
              <div className="art-annotation">
                um novo ciclo
                <br />
                <span>começa simples</span>
              </div>
            </div>
          </div>
          <div className="summary-grid">
            <a className="summary-card" href="/patients">
              <span className="summary-symbol">◉</span>
              <span className="summary-label">PACIENTES</span>
              <strong>{patients.length}</strong>
              <small>
                na sua lista <i>↗</i>
              </small>
            </a>
            <a className="summary-card" href="/sessions">
              <span className="summary-symbol">◷</span>
              <span className="summary-label">PRÓXIMAS CONSULTAS</span>
              <strong>{upcomingSessions.length}</strong>
              <small>
                agendadas <i>↗</i>
              </small>
            </a>
            <article className="summary-card secure-summary">
              <span className="summary-symbol">⌑</span>
              <span className="summary-label">PRIVACIDADE</span>
              <strong>Ativa</strong>
              <small>
                contatos criptografados <i>✓</i>
              </small>
            </article>
          </div>
          <div className="section-heading next-heading">
            <div>
              <span className="eyebrow">ROTINA DA CLÍNICA</span>
              <h2>O essencial, sempre à mão.</h2>
            </div>
          </div>
          <div className="quick-links">
            <a href="/patients">
              <span>01</span>
              <div>
                <strong>Cadastro de pacientes</strong>
                <small>Consulte e atualize os dados de contato.</small>
              </div>
              <i>↗</i>
            </a>
            <a href="/sessions">
              <span>02</span>
              <div>
                <strong>Agenda de consultas</strong>
                <small>Agende horários e acompanhe as respostas.</small>
              </div>
              <i>↗</i>
            </a>
          </div>
          <footer className="dashboard-footer">
            <span>
              CLÍNICA BORNELLO <i>✳</i>
            </span>
            <span>SEUS DADOS PERTENCEM A VOCÊ.</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
