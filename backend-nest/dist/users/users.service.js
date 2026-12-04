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
exports.UsersService = void 0;
// src/users/users.service.ts
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const bcrypt = __importStar(require("bcrypt"));
const fs = __importStar(require("fs"));
const mongoose_2 = require("mongoose");
const user_schema_1 = require("../schemas/user.schema");
let UsersService = class UsersService {
    userModel;
    constructor(userModel) {
        this.userModel = userModel;
    }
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
        }
        catch (error) {
            const message = error instanceof Error ? error.message : "Error fetching users data";
            throw new common_1.InternalServerErrorException({
                success: false,
                message: "Error fetching users data",
                error: message,
            });
        }
    }
    async getUserEmailCheck(uemail) {
        if (!uemail || typeof uemail !== "string") {
            throw new common_1.BadRequestException({ message: "Invalid email" });
        }
        try {
            // Matches both `email` (from User schema) and `uemail` if stored in legacy docs
            return await this.userModel.find({
                $or: [{ email: uemail }, { uemail }],
            });
        }
        catch {
            throw new common_1.ForbiddenException("Error in Finding the Doc");
        }
    }
    async getUserById(userid) {
        if (!userid || typeof userid !== "string" || !(0, mongoose_2.isValidObjectId)(userid)) {
            throw new common_1.BadRequestException({ message: "Invalid user id" });
        }
        try {
            return await this.userModel.findById(userid);
        }
        catch {
            throw new common_1.ForbiddenException("Error in Finding the Doc");
        }
    }
    async getUserByIdAndUpdate(userid, dto) {
        if (!userid || typeof userid !== "string" || !(0, mongoose_2.isValidObjectId)(userid)) {
            throw new common_1.BadRequestException("No record with given Id ");
        }
        const userData = {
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
            const data = await this.userModel.findByIdAndUpdate(userid, { $set: userData }, { new: true });
            if (!data) {
                throw new common_1.UnauthorizedException({
                    message: "Booking Not updated successfully",
                });
            }
            return {
                message: "Booking updated successfully",
                data,
            };
        }
        catch (err) {
            if (err instanceof common_1.HttpException) {
                throw err;
            }
            throw new common_1.InternalServerErrorException("Error in Update User");
        }
    }
    async getUserByIdAndUpdateNewImage(userid, dto, filePath) {
        if (!userid || typeof userid !== "string" || !(0, mongoose_2.isValidObjectId)(userid)) {
            throw new common_1.BadRequestException("No record with given Id ");
        }
        const userData = {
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
            const data = await this.userModel.findByIdAndUpdate(userid, { $set: userData }, { new: true });
            if (!data) {
                throw new common_1.UnauthorizedException({
                    message: "User Not updated successfully",
                });
            }
            return {
                message: "User updated successfully",
                data,
            };
        }
        catch (err) {
            if (err instanceof common_1.HttpException) {
                throw err;
            }
            throw new common_1.InternalServerErrorException("Error in Update User");
        }
    }
    async getProfileData(userid) {
        return this.getUserById(userid);
    }
    async postDeleteImage(dto) {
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
    async putUpdatePassword(id, dto) {
        if (!id || typeof id !== "string" || !(0, mongoose_2.isValidObjectId)(id)) {
            throw new common_1.BadRequestException({ message: "Invalid user id" });
        }
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(dto.password, salt);
        const updatedUserPassword = await this.userModel.findByIdAndUpdate(id, { password: hashedPassword }, { new: true });
        if (!updatedUserPassword) {
            throw new common_1.UnauthorizedException({
                message: "Password Not updated successfully",
            });
        }
        return {
            message: "Password updated successfully",
            updatedUserPassword,
        };
    }
    async deleteUser(id) {
        if (!id || typeof id !== "string" || !(0, mongoose_2.isValidObjectId)(id)) {
            throw new common_1.BadRequestException({ message: "Invalid user id" });
        }
        try {
            await this.userModel.findByIdAndDelete(id);
            return { message: "House Deleted Successfully" };
        }
        catch (error) {
            throw new common_1.UnauthorizedException({
                message: `delete House api issue : ${String(error)}`,
                error,
            });
        }
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __metadata("design:paramtypes", [mongoose_2.Model])
], UsersService);
