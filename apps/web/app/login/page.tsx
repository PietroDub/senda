import { LoginForm } from '@/components/login-form';
export default function LoginPage() {
  return (
    <main className="login-shell">
      <section className="login-story">
        <a className="brand" href="/">
          <span className="brand-mark">s</span>
          <span>
            senda<span className="brand-dot">.</span>
          </span>
        </a>
        <div className="story-copy">
          <span className="eyebrow">
            <span className="eyebrow-line" /> CUIDADO QUE ACOMPANHA
          </span>
          <h1>
            Seu tempo de
            <br />
            cuidar começa
            <br />
            <em>por aqui.</em>
          </h1>
          <p>Uma rotina mais leve começa com pequenos caminhos bem traçados.</p>
        </div>
        <div className="story-note">
          <span className="note-icon">✳</span>
          <span>
            Feito para quem cuida
            <br />
            <strong>e também merece cuidado.</strong>
          </span>
        </div>
        <div className="story-orbit orbit-one" />
        <div className="story-orbit orbit-two" />
        <span className="story-index">01 — 03&nbsp;&nbsp; • &nbsp;&nbsp; UM NOVO COMEÇO</span>
      </section>
      <section className="login-panel">
        <div className="mobile-brand">
          <span className="brand-mark">s</span>
          <span>
            senda<span className="brand-dot">.</span>
          </span>
        </div>
        <div className="login-card">
          <span className="eyebrow panel-eyebrow">ÁREA PROFISSIONAL</span>
          <h2>
            Seu espaço
            <br />
            começa aqui<span className="brand-dot">.</span>
          </h2>
          <p className="login-intro">Entre ou crie seu primeiro acesso.</p>
          <LoginForm />
          <div className="secure-note">
            <span className="lock-icon">⌑</span>
            <span>
              Seus dados protegidos com cuidado
              <br />
              <small>Conexão privada e acesso seguro</small>
            </span>
            <span className="secure-check">✓</span>
          </div>
        </div>
        <footer className="login-footer">
          <span>© 2026 senda</span>
          <span>
            PRIVACIDADE EM CADA DETALHE <i>✳</i>
          </span>
        </footer>
      </section>
    </main>
  );
}
