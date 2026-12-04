// src/houses/houses.module.ts
import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { House, HouseSchema } from "../schemas/house.schema";
import { HousesController } from "./houses.controller";
import { HousesService } from "./houses.service";

@Module({
  imports: [
    MongooseModule.forFeature([{ name: House.name, schema: HouseSchema }]),
  ],
  controllers: [HousesController],
  providers: [HousesService],
  exports: [HousesService],
})
export class HousesModule {}