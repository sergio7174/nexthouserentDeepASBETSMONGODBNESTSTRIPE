// src/schemas/house.schema.ts
import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";

export type HouseDocument = HydratedDocument<House>;

@Schema({ collection: "houses", timestamps: true })
export class House {
  @Prop({ type: String })
  houseCode?: string;

  @Prop({ type: Types.ObjectId, ref: "User" })
  ownerId?: Types.ObjectId;

  @Prop({ type: String })
  ownerfullname?: string;

  @Prop({ type: String, unique: true, sparse: true })
  owneremail?: string;

  @Prop({ type: String })
  description?: string;

  @Prop({ type: Boolean, default: false, required: true })
  booked!: boolean;

  @Prop({ type: String })
  pincode?: string;

  @Prop({ type: String })
  state?: string;

  @Prop({ type: String })
  city?: string;

  @Prop({ type: String })
  street?: string;

  @Prop({ type: String })
  landmark?: string;

  @Prop({ type: Number, default: 0 })
  totalRooms!: number;

  @Prop({ type: [String], default: [] })
  legalDocuments!: string[];

  @Prop({ type: String })
  image?: string;

  @Prop({ type: Number, default: 0 })
  RentPrice!: number;
}

export const HouseSchema = SchemaFactory.createForClass(House);