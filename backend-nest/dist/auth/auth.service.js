"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
// src/auth/auth.service.ts
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mongoose_1 = require("@nestjs/mongoose");
const bcrypt = __importStar(require("bcrypt"));
const jwt = __importStar(require("jsonwebtoken"));
const mongoose_2 = require("mongoose");
const user_schema_1 = require("../schemas/user.schema");
let AuthService = class AuthService {
    userModel;
    configService;
    tokenKey;
    constructor(userModel, configService) {
        this.userModel = userModel;
        this.configService = configService;
        this.tokenKey =
            this.configService.get("JWT_SECRETKEY") ||
                process.env.JWT_SECRETKEY ||
                process.env.TOKEN_KEY ||
                "Sergio";
    }
    async signUp(dto, filePath) {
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
        }
        catch (error) {
            const message = error instanceof Error ? error.message : "Unknown register error";
            return {
                success: false,
                message: `Register api issue : ${message}`,
                error,
            };
        }
    }
    async login(dto) {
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
                message: "Register api issue, Admin not found .. !, maybe Not Data in Database.",
                haveAdmin: "false",
            };
        }
        catch (error) {
            const message = error instanceof Error ? error.message : "Unknown admin lookup error";
            return {
                message: `Register api issue : ${message}`,
                error,
            };
        }
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(1, (0, common_1.Inject)(config_1.ConfigService)),
    __metadata("design:paramtypes", [mongoose_2.Model, config_1.ConfigService])
], AuthService);
