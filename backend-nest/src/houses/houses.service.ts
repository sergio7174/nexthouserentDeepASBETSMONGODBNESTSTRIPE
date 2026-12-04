// src/houses/houses.service.ts
import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import * as fs from "fs";
import { isValidObjectId, Model, Types } from "mongoose";
import * as path from "path";
import { House, HouseDocument } from "../schemas/house.schema";
import {
  CreateHouseDto,
  DeleteHouseImageDto,
  UpdateHouseBookedDto,
  UpdateHouseDto,
} from "./houses.dto";

@Injectable()
export class HousesService {
  constructor(
    @InjectModel(House.name) private readonly houseModel: Model<HouseDocument>
  ) {}

  private validateObjectId(id: string, label = "ID"): string {
    const trimmed = id?.trim();
    if (!trimmed || !isValidObjectId(trimmed)) {
      throw new BadRequestException({
        message: "Validation failed",
        errors: [{ field: label, message: "Invalid MongoDB ObjectId format" }],
      });
    }
    return trimmed;
  }

  private normalizeLegalDocuments(raw: unknown): string[] {
    if (Array.isArray(raw)) {
      return raw.map((item) => String(item));
    }
    if (typeof raw === "string" && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item));
        }
      } catch {
        return [raw.trim()];
      }
      return [raw.trim()];
    }
    return [];
  }

  async createHouse(dto: CreateHouseDto, filePath?: string) {
    const validOwnerId = this.validateObjectId(dto.ownerId, "ownerId");

    try {
      const image = filePath || "/uploads/default-house.jpg";
      const houseCodeExists = await this.houseModel.findOne({
        houseCode: dto.houseCode,
      });

      if (houseCodeExists) {
        throw new ConflictException({ message: "houseCode already exists" });
      }

      const newHouse = new this.houseModel({
        houseCode: dto.houseCode,
        ownerId: new Types.ObjectId(validOwnerId),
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
    } catch (error: unknown) {
      if (error instanceof HttpException) {
        throw error;
      }
      const message =
        error instanceof Error ? error.message : "Unknown create house error";
      throw new InternalServerErrorException({
        message: `create House api issue : ${message}`,
      });
    }
  }

  async listAllHousesByOwnerBfalse(ownerId: string) {
    const validOwnerId = this.validateObjectId(ownerId, "ownerId");
    try {
      const booked = false;
      const houses = await this.houseModel
        .find({ ownerId: new Types.ObjectId(validOwnerId), booked })
        .limit(12)
        .sort({ createdAt: -1 });

      return {
        message: "All Houses fetched successfully for owner and booked: false",
        total: houses.length,
        availableHousesRaw: houses,
      };
    } catch (error: unknown) {
      if (error instanceof HttpException) throw error;
      const message =
        error instanceof Error ? error.message : "Unknown error";
      throw new InternalServerErrorException({
        message: `get all Houses api issue : ${message}`,
      });
    }
  }

  async listAllHousesByOwnerBtrue(ownerId: string) {
    const validOwnerId = this.validateObjectId(ownerId, "ownerId");
    try {
      const booked = true;
      const houses = await this.houseModel
        .find({ ownerId: new Types.ObjectId(validOwnerId), booked })
        .limit(12)
        .sort({ createdAt: -1 });

      return {
        message: "Houses fetched successfully for owner and booked: true",
        total: houses.length,
        houses,
      };
    } catch (error: unknown) {
      if (error instanceof HttpException) throw error;
      const message =
        error instanceof Error ? error.message : "Unknown error";
      throw new InternalServerErrorException({
        message: `get houses by owner api issue : ${message}`,
      });
    }
  }

  async deleteImage(dto: DeleteHouseImageDto) {
    const uploadsRoot = path.resolve(process.cwd(), "uploads");
    const relativeTarget = dto.image.trim().replace(/^\/+/, "");
    const resolvedTarget = path.resolve(process.cwd(), relativeTarget);

    if (
      !resolvedTarget.startsWith(uploadsRoot + path.sep) &&
      resolvedTarget !== uploadsRoot
    ) {
      throw new BadRequestException({ message: "Invalid image path" });
    }

    return new Promise((resolve, reject) => {
      fs.unlink(resolvedTarget, (err) => {
        if (err) {
          if (err.code === "ENOENT") {
            reject(new NotFoundException({ message: "File not found" }));
            return;
          }
          reject(
            new InternalServerErrorException({ message: "Error deleting file" })
          );
          return;
        }
        resolve({ message: "File deleted successfully" });
      });
    });
  }

  async deleteHouse(id: string) {
    const validId = this.validateObjectId(id, "id");
    try {
      const housedeleted = await this.houseModel.findByIdAndDelete(validId);
      if (!housedeleted) {
        throw new NotFoundException({ message: "House not found" });
      }
      return { message: "House Deleted Successfully" };
    } catch (error: unknown) {
      if (error instanceof HttpException) throw error;
      const message =
        error instanceof Error ? error.message : "Unknown error";
      throw new InternalServerErrorException({
        message: `delete House api issue : ${message}`,
      });
    }
  }

  async updateHouse(id: string, dto: UpdateHouseDto, filePath?: string) {
    const validId = this.validateObjectId(id, "id");
    if (dto.ownerId) {
      this.validateObjectId(dto.ownerId, "ownerId");
    }

    try {
      const updatePayload: Record<string, unknown> = {
        ...dto,
        ...(dto.ownerId ? { ownerId: new Types.ObjectId(dto.ownerId) } : {}),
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

      const updatedHouse = await this.houseModel.findByIdAndUpdate(
        validId,
        updatePayload,
        { new: true }
      );

      if (!updatedHouse) {
        throw new NotFoundException({ message: "House not found" });
      }

      return {
        message: "House updated successfully",
        updatedHouse,
      };
    } catch (error: unknown) {
      if (error instanceof HttpException) throw error;
      const message =
        error instanceof Error ? error.message : "Unknown error";
      throw new InternalServerErrorException({
        message: `update House api issue : ${message}`,
      });
    }
  }

  async updateHouseBooked(id: string, dto: UpdateHouseBookedDto) {
    const validId = this.validateObjectId(id, "id");
    try {
      const updatedHousebooked = await this.houseModel.findByIdAndUpdate(
        validId,
        { booked: dto.booked },
        { new: true }
      );

      if (!updatedHousebooked) {
        throw new NotFoundException({ message: "House not found" });
      }

      return {
        message: "House updated successfully",
        updatedHousebooked,
      };
    } catch (error: unknown) {
      if (error instanceof HttpException) throw error;
      const message =
        error instanceof Error ? error.message : "Unknown error";
      throw new InternalServerErrorException({
        message: `update House booked api issue : ${message}`,
      });
    }
  }

  async updateHouseOldImage(id: string, dto: UpdateHouseDto) {
    const validId = this.validateObjectId(id, "id");
    if (dto.ownerId) {
      this.validateObjectId(dto.ownerId, "ownerId");
    }

    try {
      const updatePayload: Record<string, unknown> = {
        ...dto,
        ...(dto.ownerId ? { ownerId: new Types.ObjectId(dto.ownerId) } : {}),
        ...(dto.legalDocuments !== undefined
          ? { legalDocuments: this.normalizeLegalDocuments(dto.legalDocuments) }
          : {}),
      };

      Object.keys(updatePayload).forEach((key) => {
        if (updatePayload[key] === undefined) {
          delete updatePayload[key];
        }
      });

      const updatedHouse = await this.houseModel.findByIdAndUpdate(
        validId,
        updatePayload,
        { new: true }
      );

      if (!updatedHouse) {
        throw new NotFoundException({ message: "House not found" });
      }

      return {
        message: "House updated successfully",
        updatedHouse,
      };
    } catch (error: unknown) {
      if (error instanceof HttpException) throw error;
      const message =
        error instanceof Error ? error.message : "Unknown error";
      throw new InternalServerErrorException({
        message: `update House api issue: ${message}`,
      });
    }
  }

  async getSingleHouse(id: string) {
    const validId = this.validateObjectId(id, "id");
    try {
      const house = await this.houseModel.findById(validId);
      if (!house) {
        throw new NotFoundException({ message: "House not found" });
      }

      return {
        message: "Single House Fetched Successfully",
        house,
      };
    } catch (error: unknown) {
      if (error instanceof HttpException) throw error;
      const message =
        error instanceof Error ? error.message : "Unknown error";
      throw new InternalServerErrorException({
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
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unknown error";
      throw new InternalServerErrorException({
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
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unknown error";
      throw new InternalServerErrorException({
        message: `get all Houses api issue : ${message}`,
      });
    }
  }

  async listAllHousesByOwnerId(ownerId: string) {
    const validOwnerId = this.validateObjectId(ownerId, "ownerId");
    try {
      const houses = await this.houseModel
        .find({ ownerId: new Types.ObjectId(validOwnerId) })
        .limit(12)
        .sort({ createdAt: -1 });

      return {
        message: "All Houses fetched successfully for owner Id",
        total: houses.length,
        houses,
      };
    } catch (error: unknown) {
      if (error instanceof HttpException) throw error;
      const message =
        error instanceof Error ? error.message : "Unknown error";
      throw new InternalServerErrorException({
        message: `get all Houses api issue : ${message}`,
      });
    }
  }
}