// src/users/users.dto.ts
import { IsNotEmpty, IsOptional, IsString } from "class-validator";

export class DeleteImageDto {
  @IsNotEmpty()
  @IsString()
  image!: string;
}

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  password?: string;

  @IsOptional()
  @IsString()
  ide?: string;

  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @IsOptional()
  @IsString()
  role?: string;

  @IsOptional()
  @IsString()
  image?: string;
}

export class UpdatePasswordDto {
  @IsNotEmpty()
  @IsString()
  password!: string;
}