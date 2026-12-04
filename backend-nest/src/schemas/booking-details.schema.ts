//src/schemas/booking-details.schema.ts
import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";

export type BookingDetailsDocument = HydratedDocument<BookingDetails>;

@Schema({ collection: "bookingDetails", timestamps: true })
export class BookingDetails {
  @Prop({ type: Types.ObjectId, ref: "User" })
  ownerId?: Types.ObjectId;

  @Prop({ type: String })
  ownerfullname?: string;

  @Prop({ type: String })
  owneremail?: string;

  @Prop({ type: Types.ObjectId, ref: "User" })
  tenantId?: Types.ObjectId;

  @Prop({ type: String })
  tenantfullname?: string;

  @Prop({ type: String })
  tenantemail?: string;

  @Prop({ type: Types.ObjectId, ref: "House" })
  houseId?: Types.ObjectId;

  @Prop({ type: String })
  houseCode?: string;

  @Prop({ type: String })
  state?: string;

  @Prop({ type: String })
  city?: string;

  @Prop({ type: String })
  street?: string;

  @Prop({ type: String })
  image?: string;

  @Prop({ type: Date, default: Date.now })
  bookedAt!: Date;

  @Prop({ type: Boolean, default: false })
  ownerChecked!: boolean;

  @Prop({
    type: String,
    default: "notApplied",
    enum: ["notApplied", "approved", "rejected"],
  })
  approvalStatus!: string;

  @Prop({ type: Number, default: 0 })
  leftdays!: number;

  @Prop({ type: Date, default: Date.now })
  ContractInitDay!: Date;

  @Prop({ type: String, maxlength: 100 })
  notification?: string;

  @Prop({ type: Number, default: 0 })
  RentPrice!: number;

  @Prop({ type: Number, default: 0 })
  initialAmountToPay!: number;

  @Prop({
    type: String,
    default: "Not Paid",
    enum: ["Paid", "Not Paid"],
  })
  initialAmountToPayStatus!: string;

  @Prop({ type: Boolean, default: false })
  contract!: boolean;

  @Prop({ type: String, maxlength: 100 })
  maintenaceRequest?: string;

  @Prop({
    type: String,
    default: "None",
    enum: ["In Progress", "Completed", "Rejected", "Pending", "None"],
  })
  maintenaceRequestStatus!: string;

  @Prop({ type: Date, default: Date.now })
  lastPaymentDate!: Date;

  @Prop({
    type: String,
    default: "Pending",
    enum: ["Completed", "Pending"],
  })
  lastPaymentStatus!: string;

  @Prop({
    type: String,
    enum: ["unpaid", "paid", "failed"],
    default: "unpaid",
  })
  paymentStatus!: string;

  @Prop({ type: String, default: null })
  stripeSessionId?: string | null;

  @Prop({ type: Date, default: null })
  paidAt?: Date | null;
}

export const BookingDetailsSchema = SchemaFactory.createForClass(BookingDetails);