// src/metrics/metrics.module.ts
import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
  BookingDetails,
  BookingDetailsSchema,
} from "../schemas/booking-details.schema";
import { House, HouseSchema } from "../schemas/house.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { MetricsController } from "./metrics.controller";
import { MetricsService } from "./metrics.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: BookingDetails.name, schema: BookingDetailsSchema },
      { name: House.name, schema: HouseSchema },
    ]),
  ],
  controllers: [MetricsController],
  providers: [MetricsService],
  exports: [MetricsService],
})
export class MetricsModule {}