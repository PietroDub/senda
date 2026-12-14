import { LoginForm } from '@/components/login-form';
export default function LoginPage() {
  return (
    <main className="login-shell">
      <section className="login-story">
        <a className="brand" href="/">
          <span className="brand-mark">B</span>
          <span>
            Bornello<span className="brand-dot">.</span>
          </span>
        </a>
        <div className="story-copy">
          <span className="eyebrow">
            <span className="eyebrow-line" /> CLÍNICA BORNELLO
          </span>
          <h1>
            Consultas mais
            <br />
            simples, cuidado
            <br />
            <em>em primeiro lugar.</em>
          </h1>
          <p>Odontologia e psicologia com uma agenda clara para profissionais e pacientes.</p>
        </div>
        <div className="story-note">
          <span className="note-icon">✳</span>
          <span>
            Feito para a Clínica Bornello
            <br />
            <strong>organizar cada atendimento.</strong>
          </span>
        </div>
        <div className="story-orbit orbit-one" />
        <div className="story-orbit orbit-two" />
        <span className="story-index">01 — 03&nbsp;&nbsp; • &nbsp;&nbsp; UM NOVO COMEÇO</span>
      </section>
      <section className="login-panel">
        <div className="mobile-brand">
          <span className="brand-mark">B</span>
          <span>
            Bornello<span className="brand-dot">.</span>
          </span>
        </div>
        <div className="login-card">
          <span className="eyebrow panel-eyebrow">CLÍNICA BORNELLO · ACESSO PROFISSIONAL</span>
          <h2>
            Agenda da clínica
            <br />
            em um só lugar<span className="brand-dot">.</span>
          </h2>
          <p className="login-intro">Entre ou configure o primeiro acesso profissional.</p>
          <LoginForm />
          <div className="secure-note">
            <span className="lock-icon">⌑</span>
            <span>
              Dados da clínica protegidos
              <br />
              <small>Conexão privada e acesso seguro</small>
            </span>
            <span className="secure-check">✓</span>
          </div>
        </div>
        <footer className="login-footer">
          <span>© 2026 Clínica Bornello</span>
          <span>
            PRIVACIDADE EM CADA DETALHE <i>✳</i>
          </span>
        </footer>
      </section>
    </main>
  );
}
