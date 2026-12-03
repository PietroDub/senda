import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';

type StoredPatient = {
  id: string;
  ownerId: string;
  nameEncrypted: string;
  emailEncrypted: string | null;
  phoneEncrypted: string | null;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class PatientsService {
  private readonly encryptionKey: Buffer;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    const configuredKey = config.getOrThrow<string>('PATIENT_DATA_KEY');
    if (!/^[a-fA-F0-9]{64}$/.test(configuredKey)) {
      throw new Error('PATIENT_DATA_KEY must be a 32-byte hexadecimal value.');
    }
    this.encryptionKey = Buffer.from(configuredKey, 'hex');
  }

  async list(ownerId: string) {
    const patients = await this.prisma.patient.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
    });
    return patients.map((patient) => this.toPatientView(patient));
  }

  async get(ownerId: string, patientId: string) {
    return this.toPatientView(await this.findOwnedPatient(ownerId, patientId));
  }

  async create(ownerId: string, input: CreatePatientDto) {
    const patient = await this.prisma.patient.create({
      data: {
        ownerId,
        nameEncrypted: this.encrypt(input.name),
        emailEncrypted: this.encryptOptional(input.email),
        phoneEncrypted: this.encryptOptional(input.phone),
      },
    });
    return this.toPatientView(patient);
  }

  async update(ownerId: string, patientId: string, input: UpdatePatientDto) {
    await this.findOwnedPatient(ownerId, patientId);
    const data: {
      nameEncrypted?: string;
      emailEncrypted?: string | null;
      phoneEncrypted?: string | null;
    } = {};
    if (input.name !== undefined) data.nameEncrypted = this.encrypt(input.name);
    if (input.email !== undefined) data.emailEncrypted = this.encrypt(input.email);
    if (input.phone !== undefined) data.phoneEncrypted = this.encryptOptional(input.phone);
    const patient = await this.prisma.patient.update({ where: { id: patientId }, data });
    return this.toPatientView(patient);
  }

  async delete(ownerId: string, patientId: string) {
    await this.findOwnedPatient(ownerId, patientId);
    const linkedSessions = await this.prisma.session.count({ where: { ownerId, patientId } });
    if (linkedSessions > 0) {
      throw new ConflictException('Remova as sessões vinculadas antes de excluir este paciente.');
    }
    await this.prisma.patient.delete({ where: { id: patientId } });
    return { ok: true };
  }

  async findOwnedPatient(ownerId: string, patientId: string) {
    const patient = await this.prisma.patient.findFirst({ where: { id: patientId, ownerId } });
    if (!patient) throw new NotFoundException('Paciente não encontrado.');
    return patient;
  }

  toPatientView(patient: StoredPatient) {
    return {
      id: patient.id,
      name: this.decrypt(patient.nameEncrypted),
      email: this.decryptOptional(patient.emailEncrypted),
      phone: this.decryptOptional(patient.phoneEncrypted),
      createdAt: patient.createdAt,
      updatedAt: patient.updatedAt,
    };
  }

  private encrypt(value: string) {
    const normalized = value.trim();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.encryptionKey, iv);
    const ciphertext = Buffer.concat([cipher.update(normalized, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return [
      'v1',
      iv.toString('base64url'),
      tag.toString('base64url'),
      ciphertext.toString('base64url'),
    ].join('.');
  }

  private encryptOptional(value?: string | null) {
    return value?.trim() ? this.encrypt(value) : null;
  }

  private decryptOptional(value: string | null) {
    return value ? this.decrypt(value) : null;
  }

  private decrypt(value: string) {
    const [version, encodedIv, encodedTag, encodedCiphertext] = value.split('.');
    if (version !== 'v1' || !encodedIv || !encodedTag || !encodedCiphertext) {
      throw new Error('Formato de dado criptografado inválido.');
    }
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.encryptionKey,
      Buffer.from(encodedIv, 'base64url'),
    );
    decipher.setAuthTag(Buffer.from(encodedTag, 'base64url'));
    return Buffer.concat([
      decipher.update(Buffer.from(encodedCiphertext, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
  }
}
