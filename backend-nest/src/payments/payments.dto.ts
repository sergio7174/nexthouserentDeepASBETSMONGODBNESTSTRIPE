// src/payments/payments.dto.ts
import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class CreateCheckoutSessionDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(120)
  bookingId!: string;
}