// src/houses/houses.dto.ts
import { Transform, Type } from "class-transformer";
import {
IsBoolean,
IsEmail,
IsInt,
IsNotEmpty,
IsOptional,
IsString,
MaxLength,
Min,
} from "class-validator";

function toBoolean(value: unknown): unknown {
if (value === "true" || value === true) return true;
if (value === "false" || value === false) return false;
return value;
}

export class CreateHouseDto {
@IsNotEmpty()
@IsString()
@MaxLength(60)
houseCode!: string;

@IsNotEmpty()
@IsString()
ownerId!: string;

@IsNotEmpty()
@IsString()
@MaxLength(120)
ownerfullname!: string;

@IsNotEmpty()
@IsEmail()
@MaxLength(160)
owneremail!: string;

@IsOptional()
@IsString()
@MaxLength(2000)
description?: string;

@IsOptional()
@Transform(({ value }) => toBoolean(value))
@IsBoolean()
booked?: boolean;

@IsOptional()
@IsString()
@MaxLength(30)
pincode?: string;

@IsNotEmpty()
@IsString()
@MaxLength(100)
state!: string;

@IsNotEmpty()
@IsString()
@MaxLength(100)
city!: string;

@IsNotEmpty()
@IsString()
@MaxLength(200)
street!: string;

@IsOptional()
@IsString()
@MaxLength(200)
landmark?: string;

@IsOptional()
@Type(() => Number)
@IsInt()
@Min(0)
totalRooms?: number;

@IsOptional()
legalDocuments?: unknown;

@Type(() => Number)
@Min(0)
RentPrice!: number;
}

export class UpdateHouseDto {
@IsOptional()
@IsString()
@MaxLength(60)
houseCode?: string;

@IsOptional()
@IsString()
ownerId?: string;

@IsOptional()
@IsString()
@MaxLength(2000)
description?: string;

@IsOptional()
@Transform(({ value }) => toBoolean(value))
@IsBoolean()
booked?: boolean;

@IsOptional()
@IsString()
@MaxLength(30)
pincode?: string;

@IsOptional()
@IsString()
@MaxLength(100)
state?: string;

@IsOptional()
@IsString()
@MaxLength(100)
city?: string;

@IsOptional()
@IsString()
@MaxLength(200)
street?: string;

@IsOptional()
@IsString()
@MaxLength(200)
landmark?: string;

@IsOptional()
@Type(() => Number)
@IsInt()
@Min(0)
totalRooms?: number;

@IsOptional()
legalDocuments?: unknown;

@IsOptional()
@Type(() => Number)
@Min(0)
RentPrice?: number;

@IsOptional()
@IsString()
@MaxLength(500)
image?: string;
}

export class UpdateHouseBookedDto {
@Transform(({ value }) => toBoolean(value))
@IsBoolean()
booked!: boolean;

@IsOptional()
@IsString()
@MaxLength(60)
houseCode?: string;
}

export class DeleteHouseImageDto {
@IsNotEmpty()
@IsString()
@MaxLength(500)
image!: string;
}