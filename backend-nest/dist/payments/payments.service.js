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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var PaymentsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentsService = void 0;
// src/payments/payments.service.ts
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const stripe_1 = __importDefault(require("stripe"));
const booking_details_schema_1 = require("../schemas/booking-details.schema");
const house_schema_1 = require("../schemas/house.schema");
let PaymentsService = PaymentsService_1 = class PaymentsService {
    bookingModel;
    houseModel;
    configService;
    logger = new common_1.Logger(PaymentsService_1.name);
    stripe;
    constructor(bookingModel, houseModel, configService) {
        this.bookingModel = bookingModel;
        this.houseModel = houseModel;
        this.configService = configService;
        const secretKey = this.configService.get("STRIPE_SECRET_KEY") ||
            process.env.STRIPE_SECRET_KEY;
        this.stripe = secretKey
            ? new stripe_1.default(secretKey, {
                // @ts-expect-error This integration intentionally remains pinned to its existing API version.
                apiVersion: "2023-10-16",
            })
            : null;
        this.logger.log(`Stripe initialized: ${Boolean(this.stripe)}`);
    }
    async createCheckoutSession(dto) {
        try {
            if (!this.stripe) {
                throw new common_1.InternalServerErrorException({
                    message: "STRIPE_SECRET_KEY is not configured",
                });
            }
            const bookingId = dto.bookingId?.trim();
            console.log("Im at payments.services -line 58 - createCheckoutSession - bookingId: " +
                bookingId);
            if (!bookingId) {
                throw new common_1.BadRequestException({ message: "bookingId is required" });
            }
            if (!(0, mongoose_2.isValidObjectId)(bookingId)) {
                throw new common_1.BadRequestException({ message: "bookingId is invalid" });
            }
            const targetBooking = await this.bookingModel.findById(bookingId);
            console.log("Im at payments.services - line 68 -createCheckoutSession - bookingId: " +
                bookingId);
            if (!targetBooking) {
                throw new common_1.NotFoundException({ message: "Booking not found" });
            }
            if (targetBooking.ownerChecked !== true ||
                targetBooking.approvalStatus !== "approved") {
                throw new common_1.BadRequestException({
                    message: "Booking must be approved by the owner before payment",
                });
            }
            const houseIdStr = targetBooking.houseId?.toString();
            console.log("Im at payments.services - line 83 -createCheckoutSession - houseIdStr: " +
                houseIdStr);
            let house = houseIdStr && (0, mongoose_2.isValidObjectId)(houseIdStr)
                ? await this.houseModel.findById(houseIdStr)
                : null;
            console.log("Im at payments.services - line 81 -createCheckoutSession - house: " +
                house?.houseCode);
            if (!house && houseIdStr) {
                const houses = await this.houseModel.find({ houseId: houseIdStr });
                house = Array.isArray(houses) ? houses[0] : houses;
            }
            const amountDue = Number(targetBooking.initialAmountToPay);
            if (!Number.isFinite(amountDue) || amountDue <= 0) {
                throw new common_1.BadRequestException({
                    message: "The approved booking does not have a valid initialAmountToPay",
                });
            }
            console.log("Im at payments.services - line 93 -createCheckoutSession - amountDue: " +
                amountDue);
            const unitAmountCents = Math.round(amountDue * 100);
            console.log("Im at payments.services - line 95 -createCheckoutSession - house?.houseCode: " +
                house?.houseCode);
            console.log("Im at payments.services - line 96 -createCheckoutSession - targetBooking.houseCode: " +
                targetBooking.houseCode);
            const houseLabel = house?.houseCode ||
                targetBooking.houseCode ||
                houseIdStr ||
                "Rental";
            const clientUrl = this.configService.get("CLIENT_URL") ||
                process.env.CLIENT_URL ||
                "http://localhost:3000";
            console.log("Im at payments.services - line 109 -createCheckoutSession - clientUrl: " +
                clientUrl);
            const session = await this.stripe.checkout.sessions.create({
                mode: "payment",
                line_items: [
                    {
                        price_data: {
                            currency: "usd",
                            product_data: {
                                name: `House Booking (${houseLabel})`,
                            },
                            unit_amount: unitAmountCents,
                        },
                        quantity: 1,
                    },
                ],
                metadata: {
                    bookingId: String(targetBooking._id),
                },
                success_url: `${clientUrl}/booking/success?session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: `${clientUrl}/booking/cancel?booking_id=${targetBooking._id}`,
            });
            const paidAt = new Date();
            targetBooking.stripeSessionId = session.id;
            targetBooking.paymentStatus = "paid";
            targetBooking.initialAmountToPayStatus = "Paid";
            targetBooking.lastPaymentStatus = "Completed";
            targetBooking.lastPaymentDate = paidAt;
            targetBooking.paidAt = paidAt;
            await targetBooking.save();
            return {
                url: session.url,
                sessionId: session.id,
            };
        }
        catch (error) {
            if (error instanceof common_1.HttpException) {
                throw error;
            }
            this.logger.error("Stripe checkout error:", error);
            throw new common_1.InternalServerErrorException({
                message: "Failed to create checkout session",
            });
        }
    }
};
exports.PaymentsService = PaymentsService;
exports.PaymentsService = PaymentsService = PaymentsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(booking_details_schema_1.BookingDetails.name)),
    __param(1, (0, mongoose_1.InjectModel)(house_schema_1.House.name)),
    __param(2, (0, common_1.Inject)(config_1.ConfigService)),
    __metadata("design:paramtypes", [mongoose_2.Model, mongoose_2.Model, config_1.ConfigService])
], PaymentsService);
