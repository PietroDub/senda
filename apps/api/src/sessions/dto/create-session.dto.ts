import { IsDateString, IsMongoId } from 'class-validator';

export class CreateSessionDto {
  @IsMongoId()
  patientId!: string;

  @IsDateString()
  scheduledAt!: string;
}
