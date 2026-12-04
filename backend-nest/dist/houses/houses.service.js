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
exports.HousesService = void 0;
// src/houses/houses.service.ts
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const fs = __importStar(require("fs"));
const mongoose_2 = require("mongoose");
const path = __importStar(require("path"));
const house_schema_1 = require("../schemas/house.schema");
let HousesService = class HousesService {
    houseModel;
    constructor(houseModel) {
        this.houseModel = houseModel;
    }
    validateObjectId(id, label = "ID") {
        const trimmed = id?.trim();
        if (!trimmed || !(0, mongoose_2.isValidObjectId)(trimmed)) {
            throw new common_1.BadRequestException({
                message: "Validation failed",
                errors: [{ field: label, message: "Invalid MongoDB ObjectId format" }],
            });
        }
        return trimmed;
    }
    normalizeLegalDocuments(raw) {
        if (Array.isArray(raw)) {
            return raw.map((item) => String(item));
        }
        if (typeof raw === "string" && raw.trim()) {
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    return parsed.map((item) => String(item));
                }
            }
            catch {
                return [raw.trim()];
            }
            return [raw.trim()];
        }
        return [];
    }
    async createHouse(dto, filePath) {
        const validOwnerId = this.validateObjectId(dto.ownerId, "ownerId");
        try {
            const image = filePath || "/uploads/default-house.jpg";
            const houseCodeExists = await this.houseModel.findOne({
                houseCode: dto.houseCode,
            });
            if (houseCodeExists) {
                throw new common_1.ConflictException({ message: "houseCode already exists" });
            }
            const newHouse = new this.houseModel({
                houseCode: dto.houseCode,
                ownerId: new mongoose_2.Types.ObjectId(validOwnerId),
                ownerfullname: dto.ownerfullname,
                owneremail: dto.owneremail,
                description: dto.description ?? "",
                booked: dto.booked ?? false,
                pincode: dto.pincode ?? "",
                state: dto.state,
                city: dto.city,
                street: dto.street,
                landmark: dto.landmark ?? "",
                totalRooms: dto.totalRooms ?? 1,
                legalDocuments: this.normalizeLegalDocuments(dto.legalDocuments),
                RentPrice: dto.RentPrice,
                image,
            });
            await newHouse.save();
            return {
                NewHouse: newHouse,
                message: "House Created Successfully ..",
            };
        }
        catch (error) {
            if (error instanceof common_1.HttpException) {
                throw error;
            }
            const message = error instanceof Error ? error.message : "Unknown create house error";
            throw new common_1.InternalServerErrorException({
                message: `create House api issue : ${message}`,
            });
        }
    }
    async listAllHousesByOwnerBfalse(ownerId) {
        const validOwnerId = this.validateObjectId(ownerId, "ownerId");
        try {
            const booked = false;
            const houses = await this.houseModel
                .find({ ownerId: new mongoose_2.Types.ObjectId(validOwnerId), booked })
                .limit(12)
                .sort({ createdAt: -1 });
            return {
                message: "All Houses fetched successfully for owner and booked: false",
                total: houses.length,
                availableHousesRaw: houses,
            };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new common_1.InternalServerErrorException({
                message: `get all Houses api issue : ${message}`,
            });
        }
    }
    async listAllHousesByOwnerBtrue(ownerId) {
        const validOwnerId = this.validateObjectId(ownerId, "ownerId");
        try {
            const booked = true;
            const houses = await this.houseModel
                .find({ ownerId: new mongoose_2.Types.ObjectId(validOwnerId), booked })
                .limit(12)
                .sort({ createdAt: -1 });
            return {
                message: "Houses fetched successfully for owner and booked: true",
                total: houses.length,
                houses,
            };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new common_1.InternalServerErrorException({
                message: `get houses by owner api issue : ${message}`,
            });
        }
    }
    async deleteImage(dto) {
        const uploadsRoot = path.resolve(process.cwd(), "uploads");
        const relativeTarget = dto.image.trim().replace(/^\/+/, "");
        const resolvedTarget = path.resolve(process.cwd(), relativeTarget);
        if (!resolvedTarget.startsWith(uploadsRoot + path.sep) &&
            resolvedTarget !== uploadsRoot) {
            throw new common_1.BadRequestException({ message: "Invalid image path" });
        }
        return new Promise((resolve, reject) => {
            fs.unlink(resolvedTarget, (err) => {
                if (err) {
                    if (err.code === "ENOENT") {
                        reject(new common_1.NotFoundException({ message: "File not found" }));
                        return;
                    }
                    reject(new common_1.InternalServerErrorException({ message: "Error deleting file" }));
                    return;
                }
                resolve({ message: "File deleted successfully" });
            });
        });
    }
    async deleteHouse(id) {
        const validId = this.validateObjectId(id, "id");
        try {
            const housedeleted = await this.houseModel.findByIdAndDelete(validId);
            if (!housedeleted) {
                throw new common_1.NotFoundException({ message: "House not found" });
            }
            return { message: "House Deleted Successfully" };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new common_1.InternalServerErrorException({
                message: `delete House api issue : ${message}`,
            });
        }
    }
    async updateHouse(id, dto, filePath) {
        const validId = this.validateObjectId(id, "id");
        if (dto.ownerId) {
            this.validateObjectId(dto.ownerId, "ownerId");
        }
        try {
            const updatePayload = {
                ...dto,
                ...(dto.ownerId ? { ownerId: new mongoose_2.Types.ObjectId(dto.ownerId) } : {}),
                ...(dto.legalDocuments !== undefined
                    ? { legalDocuments: this.normalizeLegalDocuments(dto.legalDocuments) }
                    : {}),
                ...(filePath ? { image: filePath } : {}),
            };
            Object.keys(updatePayload).forEach((key) => {
                if (updatePayload[key] === undefined) {
                    delete updatePayload[key];
                }
            });
            const updatedHouse = await this.houseModel.findByIdAndUpdate(validId, updatePayload, { new: true });
            if (!updatedHouse) {
                throw new common_1.NotFoundException({ message: "House not found" });
            }
            return {
                message: "House updated successfully",
                updatedHouse,
            };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new common_1.InternalServerErrorException({
                message: `update House api issue : ${message}`,
            });
        }
    }
    async updateHouseBooked(id, dto) {
        const validId = this.validateObjectId(id, "id");
        try {
            const updatedHousebooked = await this.houseModel.findByIdAndUpdate(validId, { booked: dto.booked }, { new: true });
            if (!updatedHousebooked) {
                throw new common_1.NotFoundException({ message: "House not found" });
            }
            return {
                message: "House updated successfully",
                updatedHousebooked,
            };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new common_1.InternalServerErrorException({
                message: `update House booked api issue : ${message}`,
            });
        }
    }
    async updateHouseOldImage(id, dto) {
        const validId = this.validateObjectId(id, "id");
        if (dto.ownerId) {
            this.validateObjectId(dto.ownerId, "ownerId");
        }
        try {
            const updatePayload = {
                ...dto,
                ...(dto.ownerId ? { ownerId: new mongoose_2.Types.ObjectId(dto.ownerId) } : {}),
                ...(dto.legalDocuments !== undefined
                    ? { legalDocuments: this.normalizeLegalDocuments(dto.legalDocuments) }
                    : {}),
            };
            Object.keys(updatePayload).forEach((key) => {
                if (updatePayload[key] === undefined) {
                    delete updatePayload[key];
                }
            });
            const updatedHouse = await this.houseModel.findByIdAndUpdate(validId, updatePayload, { new: true });
            if (!updatedHouse) {
                throw new common_1.NotFoundException({ message: "House not found" });
            }
            return {
                message: "House updated successfully",
                updatedHouse,
            };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new common_1.InternalServerErrorException({
                message: `update House api issue: ${message}`,
            });
        }
    }
    async getSingleHouse(id) {
        const validId = this.validateObjectId(id, "id");
        try {
            const house = await this.houseModel.findById(validId);
            if (!house) {
                throw new common_1.NotFoundException({ message: "House not found" });
            }
            return {
                message: "Single House Fetched Successfully",
                house,
            };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new common_1.InternalServerErrorException({
                message: `get single House api issue : ${message}`,
            });
        }
    }
    async listAllHouses() {
        try {
            const houses = await this.houseModel
                .find({})
                .limit(12)
                .sort({ createdAt: -1 });
            return {
                success: true,
                data: houses,
            };
        }
        catch (error) {
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new common_1.InternalServerErrorException({
                message: `get all Houses api issue : ${message}`,
            });
        }
    }
    async listAllHousesBookedFalse() {
        try {
            const houses = await this.houseModel
                .find({ booked: false })
                .limit(12)
                .sort({ createdAt: -1 });
            return {
                message: "All Houses fetched successfully",
                total: houses.length,
                houses,
            };
        }
        catch (error) {
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new common_1.InternalServerErrorException({
                message: `get all Houses api issue : ${message}`,
            });
        }
    }
    async listAllHousesByOwnerId(ownerId) {
        const validOwnerId = this.validateObjectId(ownerId, "ownerId");
        try {
            const houses = await this.houseModel
                .find({ ownerId: new mongoose_2.Types.ObjectId(validOwnerId) })
                .limit(12)
                .sort({ createdAt: -1 });
            return {
                message: "All Houses fetched successfully for owner Id",
                total: houses.length,
                houses,
            };
        }
        catch (error) {
            if (error instanceof common_1.HttpException)
                throw error;
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new common_1.InternalServerErrorException({
                message: `get all Houses api issue : ${message}`,
            });
        }
    }
};
exports.HousesService = HousesService;
exports.HousesService = HousesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(house_schema_1.House.name)),
    __metadata("design:paramtypes", [mongoose_2.Model])
], HousesService);
