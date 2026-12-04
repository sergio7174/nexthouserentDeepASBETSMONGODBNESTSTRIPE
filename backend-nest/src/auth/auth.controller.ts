// src/auth/auth.controller.ts
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import * as fs from "fs";
import { diskStorage } from "multer";
import { extname, join } from "path";
import { LoginDto, SignUpDto } from "./auth.dto";
import { AuthService } from "./auth.service";

const uploadsDir = join(process.cwd(), "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

@Controller("api/auth")
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly authService: AuthService
  ) {}

  @Post("signUp")
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor("image", {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          cb(null, uploadsDir);
        },
        filename: (_req, file, cb) => {
          const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
          cb(null, `auth-${uniqueSuffix}${extname(file.originalname || ".jpg")}`);
        },
      }),
    })
  )
  signUp(
    @Body() dto: SignUpDto,
    @UploadedFile() file?: Express.Multer.File
  ) {
    return this.authService.signUp(dto, file?.path);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get("getoneadmin")
  @HttpCode(HttpStatus.OK)
  getOneAdmin() {
    return this.authService.getOneAdmin();
  }
}