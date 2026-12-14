import { Controller, Get, Param, Post } from '@nestjs/common';
import { SessionActionsService } from './session-actions.service';

@Controller('session-actions')
export class SessionActionsController {
  constructor(private readonly actions: SessionActionsService) {}

  @Get(':token')
  preview(@Param('token') token: string) {
    return this.actions.preview(token);
  }

  @Post(':token')
  respond(@Param('token') token: string) {
    return this.actions.respond(token);
  }
}
