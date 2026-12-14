import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 20;

@Injectable()
export class PublicRateLimitMiddleware implements NestMiddleware {
  private readonly requests = new Map<string, { count: number; resetAt: number }>();

  use(request: Request, response: Response, next: NextFunction) {
    const now = Date.now();
    const forwardedIp = request.headers['x-senda-client-ip'];
    const key =
      typeof forwardedIp === 'string' && /^[a-f\d:.]+$/i.test(forwardedIp)
        ? forwardedIp
        : (request.ip ?? request.socket.remoteAddress ?? 'unknown');
    let entry = this.requests.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + WINDOW_MS };
      this.requests.set(key, entry);
    }
    if (entry.count >= MAX_REQUESTS) {
      response.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
      response
        .status(429)
        .json({ message: 'Muitas tentativas. Aguarde um minuto e tente novamente.' });
      return;
    }
    entry.count += 1;
    if (this.requests.size > 10_000) {
      for (const [client, limit] of this.requests)
        if (limit.resetAt <= now) this.requests.delete(client);
    }
    next();
  }
}
