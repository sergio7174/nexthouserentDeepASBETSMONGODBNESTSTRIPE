// src/agent/agent.module.ts
import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import {
  BookingDetails,
  BookingDetailsSchema,
} from "../schemas/booking-details.schema";
import { House, HouseSchema } from "../schemas/house.schema";
import { User, UserSchema } from "../schemas/user.schema";
import { AgentController } from "./agent.controller";
import { AgentService } from "./agent.service";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: House.name, schema: HouseSchema },
      { name: BookingDetails.name, schema: BookingDetailsSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [AgentController],
  providers: [AgentService],
  exports: [AgentService],
})
export class AgentModule {}