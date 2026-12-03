import { Body, Controller, Delete, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { AuthenticatedRequest } from '../auth/jwt.middleware';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { SessionsService } from './sessions.service';

@Controller('sessions')
export class SessionsController {
  constructor(private readonly sessions: SessionsService) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.sessions.list(request.user.sub);
  }

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() input: CreateSessionDto) {
    return this.sessions.create(request.user.sub, input);
  }

  @Get(':id')
  get(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.sessions.get(request.user.sub, id);
  }

  @Patch(':id')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() input: UpdateSessionDto,
  ) {
    return this.sessions.update(request.user.sub, id, input);
  }

  @Delete(':id')
  delete(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.sessions.delete(request.user.sub, id);
  }
}
