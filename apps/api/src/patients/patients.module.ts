import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { JwtMiddleware } from '../auth/jwt.middleware';
import { PatientsController } from './patients.controller';
import { PatientsService } from './patients.service';

@Module({
  imports: [AuthModule],
  controllers: [PatientsController],
  providers: [PatientsService, JwtMiddleware],
  exports: [PatientsService],
})
export class PatientsModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(JwtMiddleware)
      .forRoutes(
        { path: 'patients', method: RequestMethod.ALL },
        { path: 'patients/:id', method: RequestMethod.ALL },
      );
  }
}
