'use client';
import { FormEvent, useState } from 'react';
import { authApi } from '@/lib/api';
export function LoginForm() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') await authApi.register({ name, email, password });
      else await authApi.login({ email, password });
      const destination = new URLSearchParams(window.location.search).get('next');
      window.location.assign(
        destination?.startsWith('/') && !destination.startsWith('//') ? destination : '/dashboard',
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível conectar ao serviço. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }
  return (
    <form className="login-form" onSubmit={submit}>
      {mode === 'register' && (
        <>
          <label htmlFor="name">Seu nome</label>
          <div className="input-wrap">
            <span className="input-icon">✳</span>
            <input
              id="name"
              type="text"
              placeholder="Como podemos chamar você?"
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
        </>
      )}
      <label htmlFor="email">E-mail</label>
      <div className="input-wrap">
        <span className="input-icon">✉</span>
        <input
          id="email"
          type="email"
          placeholder="voce@consultorio.com.br"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="password-heading">
        <label htmlFor="password">Senha</label>
        {mode === 'login' && (
          <a href="mailto:suporte@senda.local?subject=Recuperar%20acesso">Esqueceu?</a>
        )}
      </div>
      <div className="input-wrap">
        <span className="input-icon">♧</span>
        <input
          id="password"
          type={show ? 'text' : 'password'}
          placeholder={
            mode === 'register' ? 'Crie uma senha com 12 caracteres' : 'Sua senha de acesso'
          }
          autoComplete="current-password"
          required
          minLength={mode === 'register' ? 12 : 8}
          maxLength={72}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setShow(!show)}
          aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
        >
          {show ? '◉' : '◎'}
        </button>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="submit-button" type="submit" disabled={loading}>
        {loading ? 'Aguarde…' : mode === 'register' ? 'Criar meu acesso' : 'Entrar na minha conta'}
        <span>↗</span>
      </button>
      <button
        type="button"
        className="mode-toggle"
        onClick={() => {
          setMode(mode === 'login' ? 'register' : 'login');
          setError('');
        }}
      >
        {mode === 'register' ? 'Já tem acesso? Entrar' : 'Primeiro acesso? Criar conta'}
      </button>
      <p className="form-footnote">
        {mode === 'register'
          ? 'O cadastro fica disponível somente para a primeira conta deste ambiente.'
          : 'Acesso restrito a profissionais autorizados.'}
      </p>
    </form>
  );
}
