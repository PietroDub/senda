import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { NextFunction, Request, Response } from 'express';

export interface AuthenticatedRequest extends Request {
  user: { sub: string; email: string; name: string };
}

@Injectable()
export class JwtMiddleware implements NestMiddleware {
  constructor(private readonly jwt: JwtService) {}

  async use(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
    const authorization = req.headers.authorization;
    const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined;
    if (!token) throw new UnauthorizedException('Autenticação obrigatória.');
    try {
      req.user = await this.jwt.verifyAsync(token);
      next();
    } catch {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
  }
}
