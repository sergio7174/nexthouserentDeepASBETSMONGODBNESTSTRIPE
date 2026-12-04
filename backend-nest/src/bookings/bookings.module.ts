// src/bookings/bookings.module.ts
import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
  BookingDetails,
  BookingDetailsSchema,
} from "../schemas/booking-details.schema";
import { BookingsController } from "./bookings.controller";
import { BookingsService } from "./bookings.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BookingDetails.name, schema: BookingDetailsSchema },
    ]),
  ],
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}