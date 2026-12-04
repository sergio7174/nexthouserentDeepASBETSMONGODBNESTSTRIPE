// src/houses/houses.controller.ts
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
import {
  CreateHouseDto,
  DeleteHouseImageDto,
  UpdateHouseBookedDto,
  UpdateHouseDto,
} from "./houses.dto";
import { HousesService } from "./houses.service";

const uploadsDir = join(process.cwd(), "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const houseImageStorage = diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `house-${uniqueSuffix}${extname(file.originalname || ".jpg")}`);
  },
});

@Controller("api/house")
export class HousesController {
  constructor(
    @Inject(HousesService) private readonly housesService: HousesService
  ) {}

  @Post("createhouse")
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor("image", { storage: houseImageStorage }))
  createHouse(
    @Body() dto: CreateHouseDto,
    @UploadedFile() file?: Express.Multer.File
  ) {
    return this.housesService.createHouse(dto, file?.path);
  }

  @Post("delete-image")
  @HttpCode(HttpStatus.OK)
  deleteImage(@Body() dto: DeleteHouseImageDto) {
    return this.housesService.deleteImage(dto);
  }

  @Get("listAllHouses")
  listAllHouses() {
    return this.housesService.listAllHouses();
  }

  @Get("GetListAllHousesByOwnerId/:ownerId")
  getListAllHousesByOwnerId(@Param("ownerId") ownerId: string) {
    return this.housesService.listAllHousesByOwnerId(ownerId);
  }

  @Get("listAllHousesBookedFalse")
  listAllHousesBookedFalse() {
    return this.housesService.listAllHousesBookedFalse();
  }

  @Get("listAllbyOwnerBfalse/:ownerId")
  listAllByOwnerBfalse(@Param("ownerId") ownerId: string) {
    return this.housesService.listAllHousesByOwnerBfalse(ownerId);
  }

  @Get("listAllbyOwnerBtrue/:ownerId")
  listAllByOwnerBtrue(@Param("ownerId") ownerId: string) {
    return this.housesService.listAllHousesByOwnerBtrue(ownerId);
  }

  @Get("get-single-House/:id")
  getSingleHouse(@Param("id") id: string) {
    return this.housesService.getSingleHouse(id);
  }

  @Delete("delete-house/:id")
  deleteHouse(@Param("id") id: string) {
    return this.housesService.deleteHouse(id);
  }

  @Put("update-house/:id")
  @UseInterceptors(FileInterceptor("image", { storage: houseImageStorage }))
  updateHouse(
    @Param("id") id: string,
    @Body() dto: UpdateHouseDto,
    @UploadedFile() file?: Express.Multer.File
  ) {
    return this.housesService.updateHouse(id, dto, file?.path);
  }

  @Put("update-housebooked/:id")
  @UseInterceptors(FileInterceptor("image", { storage: houseImageStorage }))
  updateHouseBooked(
    @Param("id") id: string,
    @Body() dto: UpdateHouseBookedDto
  ) {
    return this.housesService.updateHouseBooked(id, dto);
  }

  @Put("update-houseOLdImage/:id")
  updateHouseOldImage(@Param("id") id: string, @Body() dto: UpdateHouseDto) {
    return this.housesService.updateHouseOldImage(id, dto);
  }
}