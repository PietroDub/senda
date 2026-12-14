'use client';

import { FormEvent, useState } from 'react';
import { Patient, PatientSession, SessionStatus, sessionsApi } from '@/lib/api';

const statusLabels: Record<SessionStatus, string> = {
  SCHEDULED: 'Agendada',
  CONFIRMED: 'Confirmada',
  CANCELLED: 'Cancelada',
  RESCHEDULE_REQUESTED: 'Remarcação pedida',
};

function toLocalInputValue(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function SessionManager({
  initialPatients,
  initialSessions,
}: {
  initialPatients: Patient[];
  initialSessions: PatientSession[];
}) {
  const [patients] = useState(initialPatients);
  const [sessions, setSessions] = useState(initialSessions);
  const [patientId, setPatientId] = useState(initialPatients[0]?.id ?? '');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [scheduledAt, setScheduledAt] = useState(() =>
    toLocalInputValue(new Date(Date.now() + 60 * 60 * 1000)),
  );
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const payload = {
        patientId,
        scheduledAt: new Date(scheduledAt).toISOString(),
      };
      const session = editingId
        ? await sessionsApi.update(editingId, payload)
        : await sessionsApi.create(payload);
      setSessions((current) =>
        (editingId
          ? current.map((item) => (item.id === session.id ? session : item))
          : [...current, session]
        ).sort((left, right) => Date.parse(left.scheduledAt) - Date.parse(right.scheduledAt)),
      );
      setNotice(editingId ? 'Consulta atualizada.' : 'Consulta adicionada à agenda.');
      setEditingId(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar a consulta.');
    } finally {
      setSaving(false);
    }
  }

  function edit(session: PatientSession) {
    setEditingId(session.id);
    setPatientId(session.patientId);
    setScheduledAt(toLocalInputValue(new Date(session.scheduledAt)));
    setNotice('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function changeStatus(session: PatientSession, status: SessionStatus) {
    setError('');
    setNotice('');
    try {
      const updated = await sessionsApi.update(session.id, { status });
      setSessions((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setNotice('Status atualizado.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível atualizar o status.');
    }
  }

  async function remove(session: PatientSession) {
    if (!window.confirm(`Excluir a consulta de ${session.patient.name}?`)) return;
    setError('');
    setNotice('');
    try {
      await sessionsApi.delete(session.id);
      setSessions((current) => current.filter((item) => item.id !== session.id));
      setNotice('Consulta removida da agenda.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível excluir a consulta.');
    }
  }

  return (
    <div className="manager-layout">
      <section className="manager-panel patient-form-panel">
        <div className="panel-heading">
          <span className="panel-kicker">{editingId ? 'EDITAR CONSULTA' : 'NOVA CONSULTA'}</span>
          <span className="panel-icon">◷</span>
        </div>
        <h2>{editingId ? 'Atualize o agendamento.' : 'Agende um atendimento.'}</h2>
        <p>Escolha o paciente e o horário. Um lembrete por e-mail é enviado antes da consulta.</p>
        {patients.length === 0 ? (
          <div className="empty-inline">Cadastre um paciente antes de criar uma consulta.</div>
        ) : (
          <form onSubmit={submit} className="manager-form">
            <label htmlFor="session-patient">Paciente</label>
            <select
              id="session-patient"
              required
              value={patientId}
              onChange={(event) => setPatientId(event.target.value)}
            >
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>
                  {patient.name}
                </option>
              ))}
            </select>
            <label htmlFor="session-date">Data e horário</label>
            <input
              id="session-date"
              type="datetime-local"
              required
              value={scheduledAt}
              onChange={(event) => setScheduledAt(event.target.value)}
            />
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="form-success" role="status">
                {notice}
              </p>
            )}
            <button className="submit-button manager-submit" type="submit" disabled={saving}>
              {saving ? 'Salvando…' : editingId ? 'Salvar alterações' : 'Agendar consulta'}{' '}
              <span>↗</span>
            </button>
            {editingId && (
              <button className="cancel-edit" type="button" onClick={() => setEditingId(null)}>
                Cancelar edição
              </button>
            )}
          </form>
        )}
        <div className="encryption-note">
          <span>⌑</span> Agenda visível somente na sua conta.
        </div>
      </section>

      <section className="manager-panel records-panel">
        <div className="records-heading">
          <div>
            <span className="panel-kicker">AGENDA DA CLÍNICA</span>
            <h2>
              Consultas <span className="count-pill">{sessions.length}</span>
            </h2>
          </div>
          <span className="records-mark">✳</span>
        </div>
        {sessions.length === 0 ? (
          <div className="empty-state">
            <span>◷</span>
            <h3>Há espaço para começar.</h3>
            <p>Os próximos atendimentos vão aparecer aqui, em ordem de horário.</p>
          </div>
        ) : (
          <div className="record-list session-list">
            {sessions.map((session) => (
              <article className="session-row" key={session.id}>
                <div className="session-date-block">
                  <strong>
                    {new Date(session.scheduledAt).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'short',
                    })}
                  </strong>
                  <span>
                    {new Date(session.scheduledAt).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="record-details">
                  <strong>{session.patient.name}</strong>
                  <span>
                    {session.patient.email ?? session.patient.phone ?? 'Sem contato registrado'}
                  </span>
                </div>
                <div className="session-actions">
                  <button
                    type="button"
                    onClick={() => edit(session)}
                    aria-label={`Editar consulta de ${session.patient.name}`}
                  >
                    Editar
                  </button>
                  <select
                    aria-label={`Status da consulta de ${session.patient.name}`}
                    value={session.status}
                    onChange={(event) => changeStatus(session, event.target.value as SessionStatus)}
                  >
                    {Object.entries(statusLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="danger-action"
                    onClick={() => remove(session)}
                    aria-label={`Excluir consulta de ${session.patient.name}`}
                  >
                    Excluir
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
