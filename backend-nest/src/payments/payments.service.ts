// src/payments/payments.service.ts
import {
  BadRequestException,
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel } from "@nestjs/mongoose";
import { isValidObjectId, Model } from "mongoose";
import Stripe from "stripe";
import {
  BookingDetails,
  BookingDetailsDocument,
} from "../schemas/booking-details.schema";
import { House, HouseDocument } from "../schemas/house.schema";
import { CreateCheckoutSessionDto } from "./payments.dto";

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly stripe: Stripe | null;

  constructor(
    @InjectModel(BookingDetails.name)
    private readonly bookingModel: Model<BookingDetailsDocument>,
    @InjectModel(House.name)
    private readonly houseModel: Model<HouseDocument>,
    @Inject(ConfigService)
    private readonly configService: ConfigService
  ) {
    const secretKey =
      this.configService.get<string>("STRIPE_SECRET_KEY") ||
      process.env.STRIPE_SECRET_KEY;

    this.stripe = secretKey
      ? new Stripe(secretKey, {
          // @ts-expect-error This integration intentionally remains pinned to its existing API version.
          apiVersion: "2023-10-16",
        })
      : null;

    this.logger.log(`Stripe initialized: ${Boolean(this.stripe)}`);
  }

  async createCheckoutSession(dto: CreateCheckoutSessionDto) {
    try {
      if (!this.stripe) {
        throw new InternalServerErrorException({
          message: "STRIPE_SECRET_KEY is not configured",
        });
      }

      const bookingId = dto.bookingId?.trim();
      console.log(
        "Im at payments.services -line 58 - createCheckoutSession - bookingId: " +
          bookingId
      );
      if (!bookingId) {
        throw new BadRequestException({ message: "bookingId is required" });
      }

      if (!isValidObjectId(bookingId)) {
        throw new BadRequestException({ message: "bookingId is invalid" });
      }

      const targetBooking = await this.bookingModel.findById(bookingId);
      console.log(
        "Im at payments.services - line 68 -createCheckoutSession - bookingId: " +
          bookingId
      );
      if (!targetBooking) {
        throw new NotFoundException({ message: "Booking not found" });
      }

      if (
        targetBooking.ownerChecked !== true ||
        targetBooking.approvalStatus !== "approved"
      ) {
        throw new BadRequestException({
          message: "Booking must be approved by the owner before payment",
        });
      }

      const houseIdStr = targetBooking.houseId?.toString();
      console.log(
        "Im at payments.services - line 83 -createCheckoutSession - houseIdStr: " +
          houseIdStr
      );

      let house =
        houseIdStr && isValidObjectId(houseIdStr)
          ? await this.houseModel.findById(houseIdStr)
          : null;

      console.log(
        "Im at payments.services - line 81 -createCheckoutSession - house: " +
          house?.houseCode
      );
      if (!house && houseIdStr) {
        const houses = await this.houseModel.find({ houseId: houseIdStr });
        house = Array.isArray(houses) ? houses[0] : houses;
      }

      const amountDue = Number(targetBooking.initialAmountToPay);
      if (!Number.isFinite(amountDue) || amountDue <= 0) {
        throw new BadRequestException({
          message:
            "The approved booking does not have a valid initialAmountToPay",
        });
      }
      console.log(
        "Im at payments.services - line 93 -createCheckoutSession - amountDue: " +
          amountDue
      );
      const unitAmountCents = Math.round(amountDue * 100);

      console.log(
        "Im at payments.services - line 95 -createCheckoutSession - house?.houseCode: " +
          house?.houseCode
      );
      console.log(
        "Im at payments.services - line 96 -createCheckoutSession - targetBooking.houseCode: " +
          targetBooking.houseCode
      );

      const houseLabel =
        house?.houseCode ||
        targetBooking.houseCode ||
        houseIdStr ||
        "Rental";

      const clientUrl =
        this.configService.get<string>("CLIENT_URL") ||
        process.env.CLIENT_URL ||
        "http://localhost:3000";

      console.log(
        "Im at payments.services - line 109 -createCheckoutSession - clientUrl: " +
          clientUrl
      );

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
    } catch (error: unknown) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error("Stripe checkout error:", error);
      throw new InternalServerErrorException({
        message: "Failed to create checkout session",
      });
    }
  }
}