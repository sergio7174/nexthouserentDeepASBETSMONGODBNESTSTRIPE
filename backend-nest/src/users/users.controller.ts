// src/users/users.controller.ts
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import * as fs from "fs";
import { diskStorage } from "multer";
import { extname, join } from "path";
import { DeleteImageDto, UpdatePasswordDto, UpdateUserDto } from "./users.dto";
import { UsersService } from "./users.service";

const uploadsDir = join(process.cwd(), "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

@Controller("api/user")
export class UsersController {
  constructor(
    @Inject(UsersService) private readonly usersService: UsersService
  ) {}

  @Post("delete-image")
  @HttpCode(HttpStatus.OK)
  postDeleteImage(@Body() dto: DeleteImageDto) {
    return this.usersService.postDeleteImage(dto);
  }

  @Get("getallusers")
  getAllUsers() {
    return this.usersService.getAllUsers();
  }

  @Get("uemailcheck/:uemail")
  getUserEmailCheck(@Param("uemail") uemail: string) {
    return this.usersService.getUserEmailCheck(uemail);
  }

  @Get("getuserbyid/:userid")
  getUserById(@Param("userid") userid: string) {
    return this.usersService.getUserById(userid);
  }

  @Put("updateuser/:userid")
  getUserByIdAndUpdate(
    @Param("userid") userid: string,
    @Body() dto: UpdateUserDto
  ) {
    return this.usersService.getUserByIdAndUpdate(userid, dto);
  }

  @Put("updateuserNewImage/:userid")
  @UseInterceptors(
    FileInterceptor("image", {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          cb(null, uploadsDir);
        },
        filename: (_req, file, cb) => {
          const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
          cb(null, `user-${uniqueSuffix}${extname(file.originalname || ".jpg")}`);
        },
      }),
    })
  )
  getUserByIdAndUpdateNewImage(
    @Param("userid") userid: string,
    @Body() dto: UpdateUserDto,
    @UploadedFile() file?: Express.Multer.File
  ) {
    return this.usersService.getUserByIdAndUpdateNewImage(
      userid,
      dto,
      file?.path
    );
  }

  @Put("updatepassword/:id")
  putUpdatePassword(
    @Param("id") id: string,
    @Body() dto: UpdatePasswordDto
  ) {
    return this.usersService.putUpdatePassword(id, dto);
  }

  @Get("profile/:userid")
  getProfileData(@Param("userid") userid: string) {
    return this.usersService.getProfileData(userid);
  }

  @Delete("delete-user/:id")
  deleteUser(@Param("id") id: string) {
    return this.usersService.deleteUser(id);
  }
}