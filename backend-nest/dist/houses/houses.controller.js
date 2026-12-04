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
exports.HousesController = void 0;
// src/houses/houses.controller.ts
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const fs = __importStar(require("fs"));
const multer_1 = require("multer");
const path_1 = require("path");
const houses_dto_1 = require("./houses.dto");
const houses_service_1 = require("./houses.service");
const uploadsDir = (0, path_1.join)(process.cwd(), "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });
const houseImageStorage = (0, multer_1.diskStorage)({
    destination: (_req, _file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (_req, file, cb) => {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        cb(null, `house-${uniqueSuffix}${(0, path_1.extname)(file.originalname || ".jpg")}`);
    },
});
let HousesController = class HousesController {
    housesService;
    constructor(housesService) {
        this.housesService = housesService;
    }
    createHouse(dto, file) {
        return this.housesService.createHouse(dto, file?.path);
    }
    deleteImage(dto) {
        return this.housesService.deleteImage(dto);
    }
    listAllHouses() {
        return this.housesService.listAllHouses();
    }
    getListAllHousesByOwnerId(ownerId) {
        return this.housesService.listAllHousesByOwnerId(ownerId);
    }
    listAllHousesBookedFalse() {
        return this.housesService.listAllHousesBookedFalse();
    }
    listAllByOwnerBfalse(ownerId) {
        return this.housesService.listAllHousesByOwnerBfalse(ownerId);
    }
    listAllByOwnerBtrue(ownerId) {
        return this.housesService.listAllHousesByOwnerBtrue(ownerId);
    }
    getSingleHouse(id) {
        return this.housesService.getSingleHouse(id);
    }
    deleteHouse(id) {
        return this.housesService.deleteHouse(id);
    }
    updateHouse(id, dto, file) {
        return this.housesService.updateHouse(id, dto, file?.path);
    }
    updateHouseBooked(id, dto) {
        return this.housesService.updateHouseBooked(id, dto);
    }
    updateHouseOldImage(id, dto) {
        return this.housesService.updateHouseOldImage(id, dto);
    }
};
exports.HousesController = HousesController;
__decorate([
    (0, common_1.Post)("createhouse"),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)("image", { storage: houseImageStorage })),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [houses_dto_1.CreateHouseDto, Object]),
    __metadata("design:returntype", void 0)
], HousesController.prototype, "createHouse", null);
__decorate([
    (0, common_1.Post)("delete-image"),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [houses_dto_1.DeleteHouseImageDto]),
    __metadata("design:returntype", void 0)
], HousesController.prototype, "deleteImage", null);
__decorate([
    (0, common_1.Get)("listAllHouses"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], HousesController.prototype, "listAllHouses", null);
__decorate([
    (0, common_1.Get)("GetListAllHousesByOwnerId/:ownerId"),
    __param(0, (0, common_1.Param)("ownerId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], HousesController.prototype, "getListAllHousesByOwnerId", null);
__decorate([
    (0, common_1.Get)("listAllHousesBookedFalse"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], HousesController.prototype, "listAllHousesBookedFalse", null);
__decorate([
    (0, common_1.Get)("listAllbyOwnerBfalse/:ownerId"),
    __param(0, (0, common_1.Param)("ownerId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], HousesController.prototype, "listAllByOwnerBfalse", null);
__decorate([
    (0, common_1.Get)("listAllbyOwnerBtrue/:ownerId"),
    __param(0, (0, common_1.Param)("ownerId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], HousesController.prototype, "listAllByOwnerBtrue", null);
__decorate([
    (0, common_1.Get)("get-single-House/:id"),
    __param(0, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], HousesController.prototype, "getSingleHouse", null);
__decorate([
    (0, common_1.Delete)("delete-house/:id"),
    __param(0, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], HousesController.prototype, "deleteHouse", null);
__decorate([
    (0, common_1.Put)("update-house/:id"),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)("image", { storage: houseImageStorage })),
    __param(0, (0, common_1.Param)("id")),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, houses_dto_1.UpdateHouseDto, Object]),
    __metadata("design:returntype", void 0)
], HousesController.prototype, "updateHouse", null);
__decorate([
    (0, common_1.Put)("update-housebooked/:id"),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)("image", { storage: houseImageStorage })),
    __param(0, (0, common_1.Param)("id")),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, houses_dto_1.UpdateHouseBookedDto]),
    __metadata("design:returntype", void 0)
], HousesController.prototype, "updateHouseBooked", null);
__decorate([
    (0, common_1.Put)("update-houseOLdImage/:id"),
    __param(0, (0, common_1.Param)("id")),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, houses_dto_1.UpdateHouseDto]),
    __metadata("design:returntype", void 0)
], HousesController.prototype, "updateHouseOldImage", null);
exports.HousesController = HousesController = __decorate([
    (0, common_1.Controller)("api/house"),
    __param(0, (0, common_1.Inject)(houses_service_1.HousesService)),
    __metadata("design:paramtypes", [houses_service_1.HousesService])
], HousesController);
