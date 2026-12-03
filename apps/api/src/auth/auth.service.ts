import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import { compare, hash } from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(name: string, email: string, password: string) {
    try {
      this.assertPasswordByteLength(password);
      const normalizedEmail = email.toLowerCase().trim();
      const passwordHash = await hash(password, 12);
      return await this.prisma.$transaction(async (transaction) => {
        const existingInstallation = await transaction.installation.findUnique({
          where: { id: 'primary' },
        });
        if (existingInstallation) {
          throw new ConflictException('O cadastro inicial já foi concluído.');
        }

        const user = await transaction.user.create({
          data: {
            name: name.trim(),
            email: normalizedEmail,
            passwordHash,
          },
        });
        await transaction.installation.create({
          data: { id: 'primary', ownerId: user.id },
        });
        return this.createSession(user);
      });
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('O cadastro inicial já foi concluído.');
      }
      throw error;
    }
  }

  async login(email: string, password: string) {
    this.assertPasswordByteLength(password);
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
    if (!user || !(await compare(password, user.passwordHash)))
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    return this.createSession(user);
  }

  private assertPasswordByteLength(password: string) {
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new BadRequestException('A senha pode conter no máximo 72 bytes.');
    }
  }

  private async createSession(user: { id: string; name: string; email: string }) {
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      name: user.name,
    });
    return { accessToken, user: { id: user.id, name: user.name, email: user.email } };
  }

  async session(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true },
    });
    if (!user) throw new UnauthorizedException('Sessão inválida.');
    return user;
  }
}
