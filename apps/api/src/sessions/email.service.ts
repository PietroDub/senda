import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { Transporter } from 'nodemailer';

@Injectable()
export class SessionEmailService {
  private readonly logger = new Logger(SessionEmailService.name);
  private readonly transporter: Transporter;
  private readonly from: string;
  private readonly publicUrl: string;
  private readonly consoleMode: boolean;

  constructor(config: ConfigService) {
    const port = Number(config.get('SMTP_PORT') ?? 1025);
    this.from =
      config.get<string>('MAIL_FROM') ?? 'Clínica Bornello <agenda@clinicabornello.local>';
    this.publicUrl = (config.get<string>('APP_PUBLIC_URL') ?? 'http://localhost:3000').replace(
      /\/$/,
      '',
    );
    const host = config.get<string>('SMTP_HOST') ?? 'console';
    this.consoleMode = host === 'console';
    this.transporter = this.consoleMode
      ? nodemailer.createTransport({ jsonTransport: true })
      : nodemailer.createTransport({
          host,
          port,
          secure: config.get<string>('SMTP_SECURE') === 'true',
          ...(config.get<string>('SMTP_USER') && {
            auth: {
              user: config.getOrThrow<string>('SMTP_USER'),
              pass: config.getOrThrow<string>('SMTP_PASSWORD'),
            },
          }),
        });
  }

  async sendReminder(input: {
    to: string;
    patientName: string;
    scheduledAt: Date;
    links: { confirm: string; cancel: string; reschedule: string };
  }) {
    const date = input.scheduledAt.toLocaleString('pt-BR', {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: 'America/Sao_Paulo',
    });
    const link = (token: string) => `${this.publicUrl}/respond/${encodeURIComponent(token)}`;
    const choices = [
      ['Confirmar consulta', link(input.links.confirm)],
      ['Cancelar consulta', link(input.links.cancel)],
      ['Pedir remarcação', link(input.links.reschedule)],
    ] as const;
    const text = [
      `Olá, ${input.patientName}.`,
      `Este é um lembrete da sua consulta na Clínica Bornello, marcada para ${date}.`,
      'Escolha uma opção para informar a clínica:',
      ...choices.map(([label, url]) => `${label}: ${url}`),
      'Por segurança, cada link pode ser usado uma única vez e expira no horário da consulta.',
    ].join('\n\n');
    const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#222"><p style="color:#1c6671;font-weight:700">CLÍNICA BORNELLO</p><h2>Olá, ${escapeHtml(input.patientName)}.</h2><p>Este é um lembrete da sua consulta, marcada para <strong>${escapeHtml(date)}</strong>.</p><p>Escolha uma opção para informar a clínica:</p><ul>${choices.map(([label, url]) => `<li style="margin:12px 0"><a href="${escapeHtml(url)}">${label}</a></li>`).join('')}</ul><p style="font-size:13px;color:#666">Cada link pode ser usado uma única vez e expira no horário da consulta.</p></div>`;
    const result = await this.transporter.sendMail({
      from: this.from,
      to: input.to,
      subject: 'Lembrete da sua consulta | Clínica Bornello',
      text,
      html,
    });
    this.logLocalEmail(result);
  }

  async notifyProfessional(input: {
    to: string;
    patientName: string;
    scheduledAt: Date;
    action: string;
  }) {
    const date = input.scheduledAt.toLocaleString('pt-BR', {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: 'America/Sao_Paulo',
    });
    const result = await this.transporter.sendMail({
      from: this.from,
      to: input.to,
      subject: 'Resposta ao lembrete de consulta | Clínica Bornello',
      text: `${input.patientName} respondeu ao lembrete da consulta de ${date}: ${input.action}.`,
    });
    this.logLocalEmail(result);
  }

  private logLocalEmail(result: { message?: Buffer | string }) {
    if (this.consoleMode && result.message) {
      this.logger.log(`E-mail local capturado:\n${result.message.toString()}`);
    }
  }
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character]!,
  );
}
