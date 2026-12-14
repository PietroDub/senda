import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { randomBytes, createHash } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { PatientsService } from '../patients/patients.service';
import { SessionEmailService } from './email.service';

@Injectable()
export class SessionReminderService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SessionReminderService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly patients: PatientsService,
    private readonly email: SessionEmailService,
  ) {}

  onModuleInit() {
    void this.processDueReminders();
    this.timer = setInterval(() => void this.processDueReminders(), 60_000);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async processDueReminders() {
    if (this.running) return;
    this.running = true;
    try {
      const now = new Date();
      const due = await this.prisma.session.findMany({
        where: {
          reminderAt: { lte: now },
          reminderSentAt: null,
          scheduledAt: { gt: now },
          status: { in: ['SCHEDULED', 'RESCHEDULE_REQUESTED'] },
        },
        orderBy: { reminderAt: 'asc' },
        take: 50,
      });
      for (const session of due) {
        try {
          await this.sendOne(session, now);
        } catch (error) {
          this.logger.error(`Não foi possível enviar o lembrete da sessão ${session.id}.`, error);
        }
      }
    } catch (error) {
      this.logger.error('Falha ao buscar lembretes pendentes.', error);
    } finally {
      this.running = false;
    }
  }

  private async sendOne(
    session: {
      id: string;
      ownerId: string;
      patientId: string;
      scheduledAt: Date;
    },
    now: Date,
  ) {
    const claimed = await this.prisma.session.updateMany({
      where: {
        id: session.id,
        reminderSentAt: null,
        OR: [
          { reminderLockAt: null },
          { reminderLockAt: { lt: new Date(now.getTime() - 5 * 60_000) } },
        ],
      },
      data: { reminderLockAt: now },
    });
    if (claimed.count !== 1) return;

    try {
      const patientRecord = await this.patients.findOwnedPatient(
        session.ownerId,
        session.patientId,
      );
      const patient = this.patients.toPatientView(patientRecord);
      if (!patient.email) throw new Error('Paciente sem e-mail cadastrado.');
      const owner = await this.prisma.user.findUnique({ where: { id: session.ownerId } });
      if (!owner) throw new Error('Conta profissional não encontrada.');

      await this.prisma.sessionActionToken.updateMany({
        where: { sessionId: session.id, usedAt: null, revokedAt: null },
        data: { revokedAt: now },
      });
      const actions = ['CONFIRM', 'CANCEL', 'RESCHEDULE'] as const;
      const rawTokens = Object.fromEntries(
        actions.map((action) => [action, randomBytes(32).toString('base64url')]),
      );
      const expiresAt = session.scheduledAt;
      await this.prisma.sessionActionToken.createMany({
        data: actions.map((action) => ({
          ownerId: session.ownerId,
          sessionId: session.id,
          tokenHash: hashToken(rawTokens[action]),
          action,
          expiresAt,
        })),
      });
      await this.email.sendReminder({
        to: patient.email,
        patientName: patient.name,
        scheduledAt: session.scheduledAt,
        links: {
          confirm: rawTokens.CONFIRM,
          cancel: rawTokens.CANCEL,
          reschedule: rawTokens.RESCHEDULE,
        },
      });
      await this.prisma.session.updateMany({
        where: { id: session.id, reminderLockAt: now, reminderSentAt: null },
        data: { reminderSentAt: new Date(), reminderLockAt: null },
      });
      this.logger.log(`Lembrete enviado para sessão ${session.id}.`);
    } catch (error) {
      await this.prisma.session.updateMany({
        where: { id: session.id, reminderLockAt: now, reminderSentAt: null },
        data: { reminderLockAt: null },
      });
      throw error;
    }
  }
}

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
