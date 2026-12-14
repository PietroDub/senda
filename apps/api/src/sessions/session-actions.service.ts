import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PatientsService } from '../patients/patients.service';
import { SessionEmailService } from './email.service';
import { hashToken } from './session-reminder.service';

const STATUS_BY_ACTION = {
  CONFIRM: 'CONFIRMED',
  CANCEL: 'CANCELLED',
  RESCHEDULE: 'RESCHEDULE_REQUESTED',
} as const;

@Injectable()
export class SessionActionsService {
  private readonly logger = new Logger(SessionActionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly patients: PatientsService,
    private readonly email: SessionEmailService,
  ) {}

  async preview(rawToken: string) {
    if (!/^[A-Za-z0-9_-]{40,50}$/.test(rawToken))
      throw new NotFoundException('Link inválido ou expirado.');
    const token = await this.prisma.sessionActionToken.findUnique({
      where: { tokenHash: hashToken(rawToken) },
    });
    if (!token || token.usedAt || token.revokedAt || token.expiresAt <= new Date()) {
      throw new ConflictException('Este link já foi utilizado ou expirou.');
    }
    const session = await this.prisma.session.findFirst({
      where: { id: token.sessionId, ownerId: token.ownerId },
    });
    if (!session || session.scheduledAt <= new Date() || session.status === 'CANCELLED') {
      throw new ConflictException('Esta consulta já ocorreu ou não está mais disponível.');
    }
    const copy = {
      CONFIRM: {
        action: 'CONFIRM',
        title: 'Confirmar consulta',
        message: 'Você confirma sua presença nesta consulta?',
      },
      CANCEL: {
        action: 'CANCEL',
        title: 'Cancelar consulta',
        message: 'Você deseja cancelar esta consulta?',
      },
      RESCHEDULE: {
        action: 'RESCHEDULE',
        title: 'Pedir remarcação',
        message: 'Você deseja solicitar a remarcação desta consulta?',
      },
    } as const;
    const result = copy[token.action as keyof typeof copy];
    if (!result) throw new NotFoundException('Ação de link inválida.');
    return result;
  }

  async respond(rawToken: string) {
    if (!/^[A-Za-z0-9_-]{40,50}$/.test(rawToken))
      throw new NotFoundException('Link inválido ou expirado.');
    const now = new Date();
    const token = await this.prisma.sessionActionToken.findUnique({
      where: { tokenHash: hashToken(rawToken) },
    });
    if (!token || token.usedAt || token.revokedAt || token.expiresAt <= now) {
      throw new ConflictException('Este link já foi utilizado ou expirou.');
    }

    const session = await this.prisma.session.findFirst({
      where: { id: token.sessionId, ownerId: token.ownerId },
    });
    if (!session || session.scheduledAt <= now) {
      throw new ConflictException('A consulta já ocorreu ou não está mais disponível.');
    }
    if (session.status === 'CANCELLED') {
      throw new ConflictException('Esta consulta já foi cancelada.');
    }

    const status = STATUS_BY_ACTION[token.action as keyof typeof STATUS_BY_ACTION];
    if (!status) throw new NotFoundException('Ação de link inválida.');
    await this.prisma.$transaction(async (transaction) => {
      const claimed = await transaction.sessionActionToken.updateMany({
        where: { id: token.id, usedAt: null, revokedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (claimed.count !== 1)
        throw new ConflictException('Este link já foi utilizado ou expirou.');
      await transaction.session.update({ where: { id: session.id }, data: { status } });
      await transaction.sessionActionToken.updateMany({
        where: { sessionId: session.id, id: { not: token.id }, usedAt: null, revokedAt: null },
        data: { revokedAt: now },
      });
    });

    try {
      const [patientRecord, owner] = await Promise.all([
        this.patients.findOwnedPatient(session.ownerId, session.patientId),
        this.prisma.user.findUnique({ where: { id: session.ownerId } }),
      ]);
      if (owner) {
        const patient = this.patients.toPatientView(patientRecord);
        const actionLabel = {
          CONFIRMED: 'confirmada',
          CANCELLED: 'cancelada',
          RESCHEDULE_REQUESTED: 'remarcação solicitada',
        }[status];
        await this.email.notifyProfessional({
          to: owner.email,
          patientName: patient.name,
          scheduledAt: session.scheduledAt,
          action: actionLabel,
        });
      }
    } catch (error) {
      this.logger.warn(
        `A resposta foi salva, mas não foi possível enviar o aviso à profissional: ${String(error)}`,
      );
    }

    return { status, message: 'Resposta registrada. Obrigado por avisar.' };
  }
}
