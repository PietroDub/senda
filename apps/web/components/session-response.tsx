'use client';

import { useEffect, useState } from 'react';
import { sessionActionsApi } from '@/lib/api';

export function SessionResponse({ token }: { token: string }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const [action, setAction] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    sessionActionsApi
      .preview(token)
      .then((result) => setAction({ title: result.title, message: result.message }))
      .catch((cause) => {
        setError(true);
        setMessage(cause instanceof Error ? cause.message : 'Este link não está mais disponível.');
      });
  }, [token]);

  async function respond() {
    setLoading(true);
    setError(false);
    try {
      const result = await sessionActionsApi.respond(token);
      setMessage(result.message);
    } catch (cause) {
      setError(true);
      setMessage(
        cause instanceof Error ? cause.message : 'Não foi possível registrar sua resposta.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="public-response-page">
      <section className="public-response-card">
        <a className="public-response-brand" href="/">
          Clínica Bornello<span>.</span>
        </a>
        <div className="public-response-mark" aria-hidden="true">
          ✳
        </div>
        <p className="eyebrow">RESPOSTA AO LEMBRETE</p>
        <h1>{action?.title ?? 'Resposta ao lembrete'}</h1>
        <p className="public-response-copy">
          {action?.message ?? 'Estamos verificando se este link ainda pode ser usado.'} Ao
          continuar, sua resposta será registrada e a clínica receberá um aviso.
        </p>
        {message ? (
          <div
            className={error ? 'public-response-result is-error' : 'public-response-result'}
            role="status"
          >
            {message}
          </div>
        ) : !error && action ? (
          <button className="submit-button" type="button" onClick={respond} disabled={loading}>
            {loading ? 'Registrando…' : 'Registrar resposta'} <span>↗</span>
          </button>
        ) : null}
        <p className="public-response-footnote">
          Se você não solicitou esta ação, pode fechar esta página.
        </p>
      </section>
    </main>
  );
}
