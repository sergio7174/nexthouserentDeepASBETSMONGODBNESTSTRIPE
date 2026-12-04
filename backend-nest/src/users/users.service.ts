// src/users/users.service.ts
import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import * as bcrypt from "bcrypt";
import * as fs from "fs";
import { isValidObjectId, Model } from "mongoose";
import { User, UserDocument } from "../schemas/user.schema";
import { DeleteImageDto, UpdatePasswordDto, UpdateUserDto } from "./users.dto";

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>
  ) {}

  async getAllUsers() {
    try {
      const allusers = await this.userModel
        .find({})
        .sort({ updatedAt: -1 })
        .limit(12);

      return {
        success: true,
        data: allusers,
      };
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Error fetching users data";
      throw new InternalServerErrorException({
        success: false,
        message: "Error fetching users data",
        error: message,
      });
    }
  }

  async getUserEmailCheck(uemail: string) {
    if (!uemail || typeof uemail !== "string") {
      throw new BadRequestException({ message: "Invalid email" });
    }

    try {
      // Matches both `email` (from User schema) and `uemail` if stored in legacy docs
      return await this.userModel.find({
        $or: [{ email: uemail }, { uemail }],
      });
    } catch {
      throw new ForbiddenException("Error in Finding the Doc");
    }
  }

  async getUserById(userid: string) {
    if (!userid || typeof userid !== "string" || !isValidObjectId(userid)) {
      throw new BadRequestException({ message: "Invalid user id" });
    }

    try {
      return await this.userModel.findById(userid);
    } catch {
      throw new ForbiddenException("Error in Finding the Doc");
    }
  }

  async getUserByIdAndUpdate(userid: string, dto: UpdateUserDto) {
    if (!userid || typeof userid !== "string" || !isValidObjectId(userid)) {
      throw new BadRequestException("No record with given Id ");
    }

    const userData: Record<string, unknown> = {
      fullName: dto.fullName,
      email: dto.email,
      password: dto.password,
      ide: dto.ide,
      phoneNumber: dto.phoneNumber,
      role: dto.role,
      image: dto.image,
    };

    Object.keys(userData).forEach((key) => {
      if (userData[key] === undefined) {
        delete userData[key];
      }
    });

    try {
      const data = await this.userModel.findByIdAndUpdate(
        userid,
        { $set: userData },
        { new: true }
      );

      if (!data) {
        throw new UnauthorizedException({
          message: "Booking Not updated successfully",
        });
      }

      return {
        message: "Booking updated successfully",
        data,
      };
    } catch (err: unknown) {
      if (err instanceof HttpException) {
        throw err;
      }
      throw new InternalServerErrorException("Error in Update User");
    }
  }

  async getUserByIdAndUpdateNewImage(
    userid: string,
    dto: UpdateUserDto,
    filePath?: string
  ) {
    if (!userid || typeof userid !== "string" || !isValidObjectId(userid)) {
      throw new BadRequestException("No record with given Id ");
    }

    const userData: Record<string, unknown> = {
      fullName: dto.fullName,
      email: dto.email,
      password: dto.password,
      ide: dto.ide,
      role: dto.role,
      phoneNumber: dto.phoneNumber,
      ...(filePath ? { image: filePath } : {}),
    };

    Object.keys(userData).forEach((key) => {
      if (userData[key] === undefined) {
        delete userData[key];
      }
    });

    try {
      const data = await this.userModel.findByIdAndUpdate(
        userid,
        { $set: userData },
        { new: true }
      );

      if (!data) {
        throw new UnauthorizedException({
          message: "User Not updated successfully",
        });
      }

      return {
        message: "User updated successfully",
        data,
      };
    } catch (err: unknown) {
      if (err instanceof HttpException) {
        throw err;
      }
      throw new InternalServerErrorException("Error in Update User");
    }
  }

  async getProfileData(userid: string) {
    return this.getUserById(userid);
  }

  async postDeleteImage(dto: DeleteImageDto) {
    return new Promise((resolve) => {
      fs.unlink(dto.image, (err) => {
        if (err) {
          if (err.code === "ENOENT") {
            resolve({ message: "File not found" });
            return;
          }
          resolve({ message: "Error deleting file", error: err });
          return;
        }
        resolve({ message: "File deleted successfully" });
      });
    });
  }

  async putUpdatePassword(id: string, dto: UpdatePasswordDto) {
    if (!id || typeof id !== "string" || !isValidObjectId(id)) {
      throw new BadRequestException({ message: "Invalid user id" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(dto.password, salt);

    const updatedUserPassword = await this.userModel.findByIdAndUpdate(
      id,
      { password: hashedPassword },
      { new: true }
    );

    if (!updatedUserPassword) {
      throw new UnauthorizedException({
        message: "Password Not updated successfully",
      });
    }

    return {
      message: "Password updated successfully",
      updatedUserPassword,
    };
  }

  async deleteUser(id: string) {
    if (!id || typeof id !== "string" || !isValidObjectId(id)) {
      throw new BadRequestException({ message: "Invalid user id" });
    }

    try {
      await this.userModel.findByIdAndDelete(id);
      return { message: "House Deleted Successfully" };
    } catch (error: unknown) {
      throw new UnauthorizedException({
        message: `delete House api issue : ${String(error)}`,
        error,
      });
    }
  }
}