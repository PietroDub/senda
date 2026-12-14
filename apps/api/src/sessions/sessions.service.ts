import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PatientsService } from '../patients/patients.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';

@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly patients: PatientsService,
  ) {}

  async list(ownerId: string) {
    const sessions = await this.prisma.session.findMany({
      where: { ownerId },
      orderBy: { scheduledAt: 'asc' },
    });
    return Promise.all(sessions.map((session) => this.present(ownerId, session)));
  }

  async get(ownerId: string, sessionId: string) {
    return this.present(ownerId, await this.findOwnedSession(ownerId, sessionId));
  }

  async create(ownerId: string, input: CreateSessionDto) {
    await this.patients.findOwnedPatient(ownerId, input.patientId);
    const session = await this.prisma.session.create({
      data: {
        ownerId,
        patientId: input.patientId,
        scheduledAt: new Date(input.scheduledAt),
        reminderAt: new Date(new Date(input.scheduledAt).getTime() - 24 * 60 * 60 * 1000),
      },
    });
    return this.present(ownerId, session);
  }

  async update(ownerId: string, sessionId: string, input: UpdateSessionDto) {
    await this.findOwnedSession(ownerId, sessionId);
    if (input.patientId) await this.patients.findOwnedPatient(ownerId, input.patientId);
    const session = await this.prisma.session.update({
      where: { id: sessionId },
      data: {
        ...(input.patientId !== undefined && { patientId: input.patientId }),
        ...(input.scheduledAt !== undefined && {
          scheduledAt: new Date(input.scheduledAt),
          reminderAt: new Date(new Date(input.scheduledAt).getTime() - 24 * 60 * 60 * 1000),
          reminderSentAt: null,
          reminderLockAt: null,
        }),
        ...(input.patientId !== undefined && { reminderSentAt: null, reminderLockAt: null }),
        ...(input.status === 'CANCELLED' && { reminderLockAt: null }),
        ...(input.status !== undefined && { status: input.status }),
      },
    });
    if (input.scheduledAt !== undefined || input.patientId !== undefined) {
      await this.prisma.sessionActionToken.updateMany({
        where: { sessionId, usedAt: null, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return this.present(ownerId, session);
  }

  async delete(ownerId: string, sessionId: string) {
    await this.findOwnedSession(ownerId, sessionId);
    await this.prisma.sessionActionToken.updateMany({
      where: { sessionId, usedAt: null, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.prisma.session.delete({ where: { id: sessionId } });
    return { ok: true };
  }

  private async findOwnedSession(ownerId: string, sessionId: string) {
    const session = await this.prisma.session.findFirst({ where: { id: sessionId, ownerId } });
    if (!session) throw new NotFoundException('Sessão não encontrada.');
    return session;
  }

  private async present(
    ownerId: string,
    session: {
      id: string;
      patientId: string;
      scheduledAt: Date;
      status: string;
      createdAt: Date;
      updatedAt: Date;
    },
  ) {
    const patient = await this.patients.findOwnedPatient(ownerId, session.patientId);
    return {
      id: session.id,
      patientId: session.patientId,
      patient: this.patients.toPatientView(patient),
      scheduledAt: session.scheduledAt,
      status: session.status,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    };
  }
}
