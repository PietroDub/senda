import { LogoutButton } from '@/components/logout-button';

export function AppSidebar({ userName, active }: { userName: string; active: string }) {
  return (
    <aside className="sidebar">
      <a className="brand" href="/">
        <span className="brand-mark">s</span>
        <span>
          senda<span className="brand-dot">.</span>
        </span>
      </a>
      <span className="sidebar-label">SEU ESPAÇO</span>
      <a className={`nav-item ${active === 'dashboard' ? 'active' : ''}`} href="/dashboard">
        <span>◫</span> Visão geral {active === 'dashboard' && <i />}
      </a>
      <a className={`nav-item ${active === 'patients' ? 'active' : ''}`} href="/patients">
        <span>◉</span> Pacientes {active === 'patients' && <i />}
      </a>
      <a className={`nav-item ${active === 'sessions' ? 'active' : ''}`} href="/sessions">
        <span>◷</span> Sessões {active === 'sessions' && <i />}
      </a>
      <div className="sidebar-bottom">
        <div className="sidebar-status">
          <span className="status-dot" /> Seus dados protegidos
        </div>
        <div className="profile-mini">
          <span className="avatar">{userName?.[0] ?? 'P'}</span>
          <span>
            <strong>{userName}</strong>
            <small>Profissional</small>
          </span>
          <LogoutButton />
        </div>
      </div>
    </aside>
  );
}
