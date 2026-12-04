// src/payments/payments.module.ts
import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
  BookingDetails,
  BookingDetailsSchema,
} from "../schemas/booking-details.schema";
import { House, HouseSchema } from "../schemas/house.schema";
import { PaymentsController } from "./payments.controller";
import { PaymentsService } from "./payments.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BookingDetails.name, schema: BookingDetailsSchema },
      { name: House.name, schema: HouseSchema },
    ]),
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}