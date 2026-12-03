import { IsDateString, IsIn, IsMongoId, IsOptional } from 'class-validator';

export const SESSION_STATUSES = [
  'SCHEDULED',
  'CONFIRMED',
  'CANCELLED',
  'RESCHEDULE_REQUESTED',
] as const;

export class UpdateSessionDto {
  @IsOptional()
  @IsMongoId()
  patientId?: string;

  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @IsOptional()
  @IsIn(SESSION_STATUSES)
  status?: (typeof SESSION_STATUSES)[number];
}
