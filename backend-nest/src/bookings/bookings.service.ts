// src/bookings/bookings.service.ts
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { isValidObjectId, Model } from "mongoose";
import {
  BookingDetails,
  BookingDetailsDocument,
} from "../schemas/booking-details.schema";
import {
  CreateBookingDto,
  CreateMaintReqDto,
  MarkBookingPaidDto,
  UpdateBookingDto,
  UpdateBookingHouseCheckedDto,
  UpdateMaintReqDto,
} from "./bookings.dto";

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    @InjectModel(BookingDetails.name)
    private readonly bookingModel: Model<BookingDetailsDocument>
  ) {}

  async createBooking(dto: CreateBookingDto) {
    const bookingData = {
      ownerId: dto.ownerId,
      ownerfullname: dto.ownerfullname,
      owneremail: dto.owneremail,
      tenantId: dto.tenantId,
      tenantfullname: dto.tenantfullname,
      tenantemail: dto.tenantemail,
      houseId: dto.houseId,
      houseCode: dto.houseCode,
      state: dto.state,
      city: dto.city,
      street: dto.street,
      image: dto.image,
      bookedAt: new Date(),
      ownerChecked: false,
      approvalStatus: "notApplied",
      leftdays: 0,
      ContractInitDay: new Date(),
      notification: "",
      RentPrice: dto.RentPrice,
      contract: false,
      maintenaceRequest: "",
      maintenaceRequestStatus: "None",
      lastPaymentDate: new Date(),
    };

    const booking = new this.bookingModel(bookingData);
    const newBooking = await booking.save();

    return {
      newBooking,
      message: "Booking Created Successfully ..",
    };
  }

  async listAllBookings() {
    try {
      const bookings = await this.bookingModel
        .find({})
        .limit(12)
        .sort({ createdAt: -1 });
      return {
        success: true,
        data: bookings,
      };
    } catch (error: unknown) {
      const err = error as Error;
      this.logger.error(err);
      return {
        message: `get all Bookings api issue : ${err.message}`,
        error: err,
      };
    }
  }

  async deleteBooking(id: string) {
    try {
      await this.bookingModel.findByIdAndDelete(id);
      return { message: "Booking Deleted Successfully" };
    } catch (error: unknown) {
      const err = error as Error;
      this.logger.error(err);
      return {
        message: `delete Booking api issue : ${err.message}`,
        error: err,
      };
    }
  }

  async updateBooking(id: string, dto: UpdateBookingDto, filePath?: string) {
    try {
      const updatePayload: Record<string, unknown> = {
        nameplan: dto.nameplan,
        description: dto.description,
        trialdays: dto.trialdays,
        features: dto.features,
        timedays: dto.timedays,
        cost: dto.cost,
        code: dto.code,
        status: dto.status,
        createdAt: new Date(),
        ...(filePath !== undefined ? { image: filePath } : {}),
        ...(dto.stripeSessionId !== undefined
          ? { stripeSessionId: dto.stripeSessionId }
          : {}),
        ...(dto.paymentStatus !== undefined
          ? {
              paymentStatus: dto.paymentStatus,
              paidAt:
                dto.paymentStatus === "paid"
                  ? dto.paidAt
                    ? new Date(dto.paidAt)
                    : new Date()
                  : null,
            }
          : {}),
      };

      const updatedBooking = await this.bookingModel.findByIdAndUpdate(
        id,
        updatePayload,
        { new: true }
      );

      if (updatedBooking) {
        return { message: "Booking updated successfully", updatedBooking };
      }
      return { message: "Booking Not updated successfully" };
    } catch (error: unknown) {
      this.logger.error("Error updating Booking:", error);
      return { message: "Booking Not updated successfully" };
    }
  }

  async markBookingAsPaid(dto: MarkBookingPaidDto) {
    const bookingId = dto.bookingId?.trim();
    const sessionId = dto.sessionId?.trim();

    if (!bookingId && !sessionId) {
      throw new BadRequestException({
        message: "bookingId or sessionId is required to confirm payment",
      });
    }

    const filter =
      bookingId && isValidObjectId(bookingId)
        ? { _id: bookingId }
        : { stripeSessionId: sessionId };

    const now = new Date();
    const updatedBooking = await this.bookingModel.findOneAndUpdate(
      filter,
      {
        $set: {
          paymentStatus: "paid",
          paidAt: now,
          initialAmountToPayStatus: "Paid",
          lastPaymentStatus: "Completed",
          lastPaymentDate: now,
          ...(sessionId ? { stripeSessionId: sessionId } : {}),
        },
      },
      { new: true }
    );

    if (!updatedBooking) {
      throw new NotFoundException({
        message: "Booking not found for payment confirmation",
      });
    }

    return {
      message: "Booking payment confirmed successfully",
      updatedBooking,
    };
  }

  async getSingleBooking(id: string) {
    try {
      const bookingDoc = await this.bookingModel.findById(id);
      return {
        message: "Single Booking Fetched Successfully",
        Booking: bookingDoc,
      };
    } catch (error: unknown) {
      const err = error as Error;
      this.logger.error(err);
      throw new InternalServerErrorException({
        message: `get single Booking api issue : ${err.message}`,
        error: err,
      });
    }
  }

  async listAllBookingsByTenantId(tenantId: string) {
    try {
      const Bookings = await this.bookingModel
        .find({ tenantId })
        .limit(12)
        .sort({ createdAt: -1 });

      if (Bookings.length === 0) {
        throw new HttpException(
          {
            message: "No bookings found for this tenant",
            total: 0,
            Bookings: [],
          },
          HttpStatus.NOT_FOUND
        );
      }

      return {
        message: "All Bookings fetched successfully",
        total: Bookings.length,
        Bookings,
      };
    } catch (error: unknown) {
      if (error instanceof HttpException) {
        throw error;
      }
      const err = error as Error;
      this.logger.error(err);
      throw new HttpException(
        {
          message: `get all Bookings api issue : ${err.message}`,
          error: err,
        },
        HttpStatus.UNAUTHORIZED
      );
    }
  }

  async listAllBookingsByOwnerId(ownerId: string) {
    try {
      if (!ownerId) {
        throw new HttpException(
          { message: "ownerId is required to fetch houses by owner" },
          HttpStatus.UNAUTHORIZED
        );
      }

      const ownerbooking = await this.bookingModel
        .find({ ownerId })
        .limit(12)
        .sort({ createdAt: -1 });

      if (ownerbooking.length > 0) {
        return {
          message: "Houses fetched successfully for owner and booked: true",
          total: ownerbooking.length,
          ownerbooking,
        };
      }

      throw new HttpException(
        {
          message:
            "get houses by owner api issue. Database Empty for this ownerId and booked: true",
        },
        HttpStatus.UNAUTHORIZED
      );
    } catch (error: unknown) {
      if (error instanceof HttpException) {
        throw error;
      }
      const err = error as Error;
      this.logger.error("Error fetching houses by owner:", err);
      throw new HttpException(
        {
          message: `get houses by owner api issue : ${err.message}`,
          error: err,
        },
        HttpStatus.UNAUTHORIZED
      );
    }
  }

  async updateBookingHouseChecked(
    id: string,
    dto: UpdateBookingHouseCheckedDto
  ) {
    const monthlyPrice = Number(dto.RentPrice ?? 0);

    const today = new Date();
    const currentDay = today.getDate();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();

    const totalDaysInMonth = new Date(
      currentYear,
      currentMonth + 1,
      0
    ).getDate();
    const dailyRate = monthlyPrice / totalDaysInMonth;
    const daysLeftInMonth = totalDaysInMonth - currentDay + 1;
    const initialAmountToPay = parseFloat(
      (dailyRate * daysLeftInMonth).toFixed(2)
    );

    try {
      const updatedHousebookedownerChecked =
        await this.bookingModel.findByIdAndUpdate(
          id,
          {
            ownerChecked: dto.ownerChecked,
            approvalStatus: dto.approvalStatus,
            leftdays: daysLeftInMonth,
            initialAmountToPay,
            initialAmountToPayStatus: "Not Paid",
            contract: true,
          },
          { new: true }
        );

      if (updatedHousebookedownerChecked) {
        return {
          message: "Booking updated successfully",
          updatedHousebookedownerChecked,
        };
      }

      throw new HttpException(
        { message: "Booking Not updated successfully" },
        HttpStatus.UNAUTHORIZED
      );
    } catch (error: unknown) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error("Error updating House:", error);
      throw new HttpException(
        { message: "Booking Not updated successfully" },
        HttpStatus.UNAUTHORIZED
      );
    }
  }

  async createMaintenanceRequest(id: string, dto: CreateMaintReqDto) {
    try {
      const maintenaceRequestUpdated =
        await this.bookingModel.findByIdAndUpdate(
          id,
          {
            maintenaceRequest: dto.maintenaceRequest,
          },
          { new: true }
        );

      if (maintenaceRequestUpdated) {
        return {
          message: "Booking updated successfully",
          maintenaceRequestUpdated,
        };
      }

      throw new HttpException(
        { message: "Booking Not updated successfully" },
        HttpStatus.UNAUTHORIZED
      );
    } catch (error: unknown) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error("Error updating House:", error);
      throw new HttpException(
        { message: "Booking Not updated successfully" },
        HttpStatus.UNAUTHORIZED
      );
    }
  }

  async updateMaintenanceRequest(id: string, dto: UpdateMaintReqDto) {
    try {
      const maintenaceRequestUpdated =
        await this.bookingModel.findByIdAndUpdate(
          id,
          {
            maintenaceRequest: dto.maintenaceRequest,
            maintenaceRequestStatus: dto.maintenaceRequestStatus,
          },
          { new: true }
        );

      if (maintenaceRequestUpdated) {
        return {
          message: "Booking updated successfully",
          maintenaceRequestUpdated,
        };
      }

      throw new HttpException(
        { message: "Booking Not updated successfully" },
        HttpStatus.UNAUTHORIZED
      );
    } catch (error: unknown) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error("Error updating Booking:", error);
      throw new HttpException(
        { message: "Booking Not updated successfully" },
        HttpStatus.UNAUTHORIZED
      );
    }
  }
}