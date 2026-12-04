// src/auth/auth.service.ts
import { Inject, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel } from "@nestjs/mongoose";
import * as bcrypt from "bcrypt";
import * as jwt from "jsonwebtoken";
import { Model } from "mongoose";
import { User, UserDocument } from "../schemas/user.schema";
import { LoginDto, SignUpDto } from "./auth.dto";

@Injectable()
export class AuthService {
  private readonly tokenKey: string;

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @Inject(ConfigService) private readonly configService: ConfigService
  ) {
    this.tokenKey =
      this.configService.get<string>("JWT_SECRETKEY") ||
      process.env.JWT_SECRETKEY ||
      process.env.TOKEN_KEY ||
      "Sergio";
  }

  async signUp(dto: SignUpDto, filePath?: string) {
    try {
      if (!(dto.email && dto.password)) {
        return { message: "Email and password not present" };
      }

      const emailExists = await this.userModel.findOne({ email: dto.email });
      if (emailExists) {
        return { message: "Email already exits" };
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(dto.password, salt);

      const newUser = new this.userModel({
        fullName: dto.fullName,
        email: dto.email,
        password: hashedPassword,
        ide: dto.ide,
        phoneNumber: dto.phoneNumber,
        role: dto.role || "None",
        image: filePath ?? "",
      });

      await newUser.save();

      return {
        newUser,
        message: "User Register Successfully ..",
      };
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unknown register error";
      return {
        success: false,
        message: `Register api issue : ${message}`,
        error,
      };
    }
  }

  async login(dto: LoginDto) {
    const email = dto.email;
    const password = dto.password;

    const user = await this.userModel.findOne({ email });
    if (!user) {
      return { message: "User does not exists" };
    }

    if (typeof user.password !== "string") {
      return { message: "Invalid Credentials!, Incorrect Password .." };
    }

    const isMatchedPassword = await bcrypt.compare(password, user.password);
    if (!isMatchedPassword) {
      return { message: "Invalid Credentials!, Incorrect Password .." };
    }

    const token = jwt.sign({ id: user._id }, this.tokenKey, {
      expiresIn: "1d",
    });

    return {
      user,
      token,
      message: "Login Successful",
    };
  }

  async getOneAdmin() {
    try {
      const haveAdmin = await this.userModel.find({ role: "Admin" });

      if (haveAdmin.length > 0) {
        return { data: haveAdmin.length };
      }

      return {
        message:
          "Register api issue, Admin not found .. !, maybe Not Data in Database.",
        haveAdmin: "false",
      };
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unknown admin lookup error";
      return {
        message: `Register api issue : ${message}`,
        error,
      };
    }
  }
}