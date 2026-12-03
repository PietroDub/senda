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
          <span>SEU ESPAÇO, NO SEU TEMPO</span>
          <div>
            <span className="top-dot" /> DADOS PROTEGIDOS
          </div>
        </header>
        <div className="dashboard-content">
          <span className="eyebrow">
            <span className="eyebrow-line" /> VISÃO GERAL
          </span>
          <h1>
            Olá, {user.name?.split(' ')[0] ?? 'por aí'}
            <span className="brand-dot">.</span>
          </h1>
          <p className="dashboard-lede">Sua rotina, com mais espaço para o que importa.</p>
          <div className="welcome-card">
            <div className="welcome-text">
              <span className="welcome-kicker">
                SEU CONSULTÓRIO, ORGANIZADO <span>✳</span>
              </span>
              <h2>
                Um lugar tranquilo
                <br />
                para organizar
                <br />
                <em>o que importa.</em>
              </h2>
              <p>
                Pacientes e sessões ficam reunidos em um espaço privado, pensado para facilitar sua
                rotina.
              </p>
              <a href="/sessions">
                Abrir minha agenda <span>↗</span>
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
              <span className="summary-label">PRÓXIMAS SESSÕES</span>
              <strong>{upcomingSessions.length}</strong>
              <small>
                na agenda <i>↗</i>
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
              <span className="eyebrow">A SEGUNDA ETAPA</span>
              <h2>Seu espaço está tomando forma.</h2>
            </div>
            <span className="phase-chip">
              ETAPA 02 <b>●</b> 03
            </span>
          </div>
          <div className="quick-links">
            <a href="/patients">
              <span>01</span>
              <div>
                <strong>Organize os pacientes</strong>
                <small>Cadastre e atualize informações protegidas.</small>
              </div>
              <i>↗</i>
            </a>
            <a href="/sessions">
              <span>02</span>
              <div>
                <strong>Cuide da agenda</strong>
                <small>Agende horários e acompanhe o status de cada sessão.</small>
              </div>
              <i>↗</i>
            </a>
          </div>
          <footer className="dashboard-footer">
            <span>
              FEITO COM CUIDADO <i>✳</i>
            </span>
            <span>SEUS DADOS PERTENCEM A VOCÊ.</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
