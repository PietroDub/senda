import { redirect } from 'next/navigation';
import { AppSidebar } from '@/components/app-sidebar';
import { PatientManager } from '@/components/patient-manager';
import { apiFetch, Patient } from '@/lib/api';
import { requireUser } from '@/lib/server-session';

export default async function PatientsPage() {
  const { user, token } = await requireUser();
  const response = await apiFetch('/patients', { headers: { authorization: `Bearer ${token}` } });
  if (!response.ok) redirect('/login');
  const patients: Patient[] = await response.json();

  return (
    <main className="workspace-shell">
      <AppSidebar userName={user.name} active="patients" />
      <section className="workspace-main">
        <header className="dashboard-top">
          <span>BORNELLO&nbsp; / &nbsp;PACIENTES</span>
          <div>
            <span className="top-dot" /> DADOS PROTEGIDOS
          </div>
        </header>
        <div className="workspace-content">
          <span className="eyebrow">
            <span className="eyebrow-line" /> CADASTRO DE PACIENTES
          </span>
          <div className="workspace-title-row">
            <div>
              <h1>
                Pacientes<span className="brand-dot">.</span>
              </h1>
              <p>Dados de contato organizados para facilitar a rotina da clínica.</p>
            </div>
            <span className="page-index">
              01 <i>/</i> 02
            </span>
          </div>
          <PatientManager initialPatients={patients} />
          <footer className="dashboard-footer">
            <span>
              CONTATOS CRIPTOGRAFADOS <i>✳</i>
            </span>
            <span>VISÍVEL SOMENTE NA SUA CONTA.</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
