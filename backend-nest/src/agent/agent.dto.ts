// src/agent/agent.dto.ts
import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";

export class AgentTurnDto {
  @IsString()
  @MaxLength(120)
  thread_id!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  message?: string;

  @IsOptional()
  decision?: "approve" | "reject" | { approved: boolean };

  @IsOptional()
  @IsString()
  tenant_id?: string;
}

export class ListHousesQueryDto {
  @IsOptional()
  limit?: number;
}

export class CreateBookingDecisionDto {
  @IsOptional()
  @IsIn(["approve", "reject"])
  decision?: "approve" | "reject";
}