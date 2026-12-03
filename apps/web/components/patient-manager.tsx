'use client';

import { FormEvent, useState } from 'react';
import { Patient, patientsApi } from '@/lib/api';

type PatientForm = { name: string; email: string; phone: string };
const emptyForm: PatientForm = { name: '', email: '', phone: '' };

export function PatientManager({ initialPatients }: { initialPatients: Patient[] }) {
  const [patients, setPatients] = useState(initialPatients);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const patient = editingId
        ? await patientsApi.update(editingId, {
            name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone.trim() || null,
          })
        : await patientsApi.create({
            name: form.name.trim(),
            email: form.email.trim(),
            ...(form.phone.trim() && { phone: form.phone.trim() }),
          });
      setPatients((current) =>
        editingId
          ? current.map((item) => (item.id === patient.id ? patient : item))
          : [patient, ...current],
      );
      setNotice(editingId ? 'Dados do paciente atualizados.' : 'Paciente adicionado à sua lista.');
      setForm(emptyForm);
      setEditingId(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar o paciente.');
    } finally {
      setSaving(false);
    }
  }

  function edit(patient: Patient) {
    setEditingId(patient.id);
    setForm({ name: patient.name, email: patient.email ?? '', phone: patient.phone ?? '' });
    setNotice('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function remove(patient: Patient) {
    if (!window.confirm(`Excluir ${patient.name} da lista?`)) return;
    setError('');
    setNotice('');
    try {
      await patientsApi.delete(patient.id);
      setPatients((current) => current.filter((item) => item.id !== patient.id));
      setNotice('Paciente removido.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível excluir o paciente.');
    }
  }

  return (
    <div className="manager-layout">
      <section className="manager-panel patient-form-panel">
        <div className="panel-heading">
          <span className="panel-kicker">{editingId ? 'ATUALIZAR CADASTRO' : 'NOVO CADASTRO'}</span>
          <span className="panel-icon">✳</span>
        </div>
        <h2>{editingId ? 'Ajuste os dados.' : 'Quem vamos acompanhar?'}</h2>
        <p>Informações criptografadas e visíveis somente na sua conta.</p>
        <form onSubmit={submit} className="manager-form">
          <label htmlFor="patient-name">Nome</label>
          <input
            id="patient-name"
            required
            minLength={2}
            maxLength={100}
            autoComplete="name"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            placeholder="Nome do paciente"
          />
          <label htmlFor="patient-email">E-mail</label>
          <input
            id="patient-email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            placeholder="pessoa@email.com"
          />
          <label htmlFor="patient-phone">
            Telefone <span>OPCIONAL</span>
          </label>
          <input
            id="patient-phone"
            type="tel"
            minLength={8}
            maxLength={30}
            autoComplete="tel"
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
            placeholder="(00) 00000-0000"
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
            {saving ? 'Salvando…' : editingId ? 'Salvar alterações' : 'Adicionar paciente'}
            <span>↗</span>
          </button>
          {editingId && (
            <button
              className="cancel-edit"
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
              }}
            >
              Cancelar edição
            </button>
          )}
        </form>
        <div className="encryption-note">
          <span>⌑</span> Seus dados ficam protegidos com criptografia.
        </div>
      </section>

      <section className="manager-panel records-panel">
        <div className="records-heading">
          <div>
            <span className="panel-kicker">SUA LISTA</span>
            <h2>
              Pacientes <span className="count-pill">{patients.length}</span>
            </h2>
          </div>
          <span className="records-mark">↗</span>
        </div>
        {patients.length === 0 ? (
          <div className="empty-state">
            <span>✳</span>
            <h3>Um começo de cada vez.</h3>
            <p>Adicione o primeiro paciente usando o formulário ao lado.</p>
          </div>
        ) : (
          <div className="record-list">
            {patients.map((patient) => (
              <article className="record-row" key={patient.id}>
                <span className="record-avatar">{patient.name.slice(0, 1).toUpperCase()}</span>
                <div className="record-details">
                  <strong>{patient.name}</strong>
                  <span>{patient.email ?? patient.phone ?? 'Sem contato registrado'}</span>
                  {patient.email && patient.phone && <small>{patient.phone}</small>}
                </div>
                <div className="record-actions">
                  <button
                    type="button"
                    onClick={() => edit(patient)}
                    aria-label={`Editar ${patient.name}`}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="danger-action"
                    onClick={() => remove(patient)}
                    aria-label={`Excluir ${patient.name}`}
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
