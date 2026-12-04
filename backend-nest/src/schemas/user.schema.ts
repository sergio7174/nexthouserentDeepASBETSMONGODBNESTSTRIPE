// src/schemas/user.schema.ts
import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type UserDocument = HydratedDocument<User>;

@Schema({ collection: "users", timestamps: true })
export class User {
  @Prop({ type: String })
  fullName?: string;

  @Prop({ type: String, unique: true, sparse: true })
  email?: string;

  @Prop({ type: String, unique: true, sparse: true })
  ide?: string;

  @Prop({ type: String })
  password?: string;

  @Prop({
    type: String,
    required: true,
    enum: ["Admin", "Owner", "Tenant", "None"],
    default: "None",
  })
  role!: string;

  @Prop({ type: String, required: true })
  image!: string;

  @Prop({ type: String })
  phoneNumber?: string;
}

export const UserSchema = SchemaFactory.createForClass(User);