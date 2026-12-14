import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { JwtMiddleware } from '../auth/jwt.middleware';
import { PatientsModule } from '../patients/patients.module';
import { SessionsController } from './sessions.controller';
import { SessionActionsController } from './session-actions.controller';
import { SessionActionsService } from './session-actions.service';
import { PublicRateLimitMiddleware } from './public-rate-limit.middleware';
import { SessionEmailService } from './email.service';
import { SessionReminderService } from './session-reminder.service';
import { SessionsService } from './sessions.service';

@Module({
  imports: [AuthModule, PatientsModule],
  controllers: [SessionsController, SessionActionsController],
  providers: [
    SessionsService,
    SessionActionsService,
    SessionEmailService,
    SessionReminderService,
    PublicRateLimitMiddleware,
    JwtMiddleware,
  ],
  exports: [SessionsService],
})
export class SessionsModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(PublicRateLimitMiddleware)
      .forRoutes(
        { path: 'session-actions/:token', method: RequestMethod.GET },
        { path: 'session-actions/:token', method: RequestMethod.POST },
      );
    consumer
      .apply(JwtMiddleware)
      .forRoutes(
        { path: 'sessions', method: RequestMethod.ALL },
        { path: 'sessions/:id', method: RequestMethod.ALL },
      );
  }
}
