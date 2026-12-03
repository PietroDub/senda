import { Body, Controller, Delete, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { AuthenticatedRequest } from '../auth/jwt.middleware';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PatientsService } from './patients.service';

@Controller('patients')
export class PatientsController {
  constructor(private readonly patients: PatientsService) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.patients.list(request.user.sub);
  }

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() input: CreatePatientDto) {
    return this.patients.create(request.user.sub, input);
  }

  @Get(':id')
  get(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.patients.get(request.user.sub, id);
  }

  @Patch(':id')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() input: UpdatePatientDto,
  ) {
    return this.patients.update(request.user.sub, id, input);
  }

  @Delete(':id')
  delete(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.patients.delete(request.user.sub, id);
  }
}
