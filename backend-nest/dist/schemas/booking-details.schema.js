"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BookingDetailsSchema = exports.BookingDetails = void 0;
//src/schemas/booking-details.schema.ts
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
let BookingDetails = class BookingDetails {
    ownerId;
    ownerfullname;
    owneremail;
    tenantId;
    tenantfullname;
    tenantemail;
    houseId;
    houseCode;
    state;
    city;
    street;
    image;
    bookedAt;
    ownerChecked;
    approvalStatus;
    leftdays;
    ContractInitDay;
    notification;
    RentPrice;
    initialAmountToPay;
    initialAmountToPayStatus;
    contract;
    maintenaceRequest;
    maintenaceRequestStatus;
    lastPaymentDate;
    lastPaymentStatus;
    paymentStatus;
    stripeSessionId;
    paidAt;
};
exports.BookingDetails = BookingDetails;
__decorate([
    (0, mongoose_1.Prop)({ type: mongoose_2.Types.ObjectId, ref: "User" }),
    __metadata("design:type", mongoose_2.Types.ObjectId)
], BookingDetails.prototype, "ownerId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String }),
    __metadata("design:type", String)
], BookingDetails.prototype, "ownerfullname", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String }),
    __metadata("design:type", String)
], BookingDetails.prototype, "owneremail", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: mongoose_2.Types.ObjectId, ref: "User" }),
    __metadata("design:type", mongoose_2.Types.ObjectId)
], BookingDetails.prototype, "tenantId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String }),
    __metadata("design:type", String)
], BookingDetails.prototype, "tenantfullname", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String }),
    __metadata("design:type", String)
], BookingDetails.prototype, "tenantemail", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: mongoose_2.Types.ObjectId, ref: "House" }),
    __metadata("design:type", mongoose_2.Types.ObjectId)
], BookingDetails.prototype, "houseId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String }),
    __metadata("design:type", String)
], BookingDetails.prototype, "houseCode", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String }),
    __metadata("design:type", String)
], BookingDetails.prototype, "state", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String }),
    __metadata("design:type", String)
], BookingDetails.prototype, "city", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String }),
    __metadata("design:type", String)
], BookingDetails.prototype, "street", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String }),
    __metadata("design:type", String)
], BookingDetails.prototype, "image", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Date, default: Date.now }),
    __metadata("design:type", Date)
], BookingDetails.prototype, "bookedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Boolean, default: false }),
    __metadata("design:type", Boolean)
], BookingDetails.prototype, "ownerChecked", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        type: String,
        default: "notApplied",
        enum: ["notApplied", "approved", "rejected"],
    }),
    __metadata("design:type", String)
], BookingDetails.prototype, "approvalStatus", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: 0 }),
    __metadata("design:type", Number)
], BookingDetails.prototype, "leftdays", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Date, default: Date.now }),
    __metadata("design:type", Date)
], BookingDetails.prototype, "ContractInitDay", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, maxlength: 100 }),
    __metadata("design:type", String)
], BookingDetails.prototype, "notification", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: 0 }),
    __metadata("design:type", Number)
], BookingDetails.prototype, "RentPrice", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Number, default: 0 }),
    __metadata("design:type", Number)
], BookingDetails.prototype, "initialAmountToPay", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        type: String,
        default: "Not Paid",
        enum: ["Paid", "Not Paid"],
    }),
    __metadata("design:type", String)
], BookingDetails.prototype, "initialAmountToPayStatus", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Boolean, default: false }),
    __metadata("design:type", Boolean)
], BookingDetails.prototype, "contract", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, maxlength: 100 }),
    __metadata("design:type", String)
], BookingDetails.prototype, "maintenaceRequest", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        type: String,
        default: "None",
        enum: ["In Progress", "Completed", "Rejected", "Pending", "None"],
    }),
    __metadata("design:type", String)
], BookingDetails.prototype, "maintenaceRequestStatus", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Date, default: Date.now }),
    __metadata("design:type", Date)
], BookingDetails.prototype, "lastPaymentDate", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        type: String,
        default: "Pending",
        enum: ["Completed", "Pending"],
    }),
    __metadata("design:type", String)
], BookingDetails.prototype, "lastPaymentStatus", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        type: String,
        enum: ["unpaid", "paid", "failed"],
        default: "unpaid",
    }),
    __metadata("design:type", String)
], BookingDetails.prototype, "paymentStatus", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: String, default: null }),
    __metadata("design:type", Object)
], BookingDetails.prototype, "stripeSessionId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Date, default: null }),
    __metadata("design:type", Object)
], BookingDetails.prototype, "paidAt", void 0);
exports.BookingDetails = BookingDetails = __decorate([
    (0, mongoose_1.Schema)({ collection: "bookingDetails", timestamps: true })
], BookingDetails);
exports.BookingDetailsSchema = mongoose_1.SchemaFactory.createForClass(BookingDetails);
