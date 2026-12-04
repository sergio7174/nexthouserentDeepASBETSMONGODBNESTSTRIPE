// src/bookings/bookings.dto.ts
import { Transform, Type } from "class-transformer";
import { IsBoolean, IsNumber, IsOptional, IsString } from "class-validator";

export class CreateBookingDto {
  @IsOptional()
  @IsString()
  ownerId?: string;

  @IsOptional()
  @IsString()
  ownerfullname?: string;

  @IsOptional()
  @IsString()
  owneremail?: string;

  @IsOptional()
  @IsString()
  tenantId?: string;

  @IsOptional()
  @IsString()
  tenantfullname?: string;

  @IsOptional()
  @IsString()
  tenantemail?: string;

  @IsOptional()
  @IsString()
  houseId?: string;

  @IsOptional()
  @IsString()
  houseCode?: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  street?: string;

  @IsOptional()
  @IsString()
  image?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  RentPrice?: number;
}

export class UpdateBookingDto {
  @IsOptional()
  @IsString()
  nameplan?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  trialdays?: unknown;

  @IsOptional()
  features?: unknown;

  @IsOptional()
  timedays?: unknown;

  @IsOptional()
  cost?: unknown;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  paymentStatus?: "unpaid" | "paid" | "failed";

  @IsOptional()
  @IsString()
  stripeSessionId?: string;

  @IsOptional()
  paidAt?: Date | string;
}

export class UpdateBookingHouseCheckedDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  RentPrice?: number;

  @IsOptional()
  @Transform(({ value }) => value === true || value === "true")
  @IsBoolean()
  ownerChecked?: boolean;

  @IsOptional()
  @IsString()
  approvalStatus?: string;
}

export class CreateMaintReqDto {
  @IsOptional()
  @IsString()
  maintenaceRequest?: string;
}

export class UpdateMaintReqDto {
  @IsOptional()
  @IsString()
  maintenaceRequest?: string;

  @IsOptional()
  @IsString()
  maintenaceRequestStatus?: string;
}

export class MarkBookingPaidDto {
  @IsOptional()
  @IsString()
  bookingId?: string;

  @IsOptional()
  @IsString()
  sessionId?: string;
}