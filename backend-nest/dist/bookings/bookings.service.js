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
var BookingsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.BookingsService = void 0;
// src/bookings/bookings.service.ts
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const booking_details_schema_1 = require("../schemas/booking-details.schema");
let BookingsService = BookingsService_1 = class BookingsService {
    bookingModel;
    logger = new common_1.Logger(BookingsService_1.name);
    constructor(bookingModel) {
        this.bookingModel = bookingModel;
    }
    async createBooking(dto) {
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
        }
        catch (error) {
            const err = error;
            this.logger.error(err);
            return {
                message: `get all Bookings api issue : ${err.message}`,
                error: err,
            };
        }
    }
    async deleteBooking(id) {
        try {
            await this.bookingModel.findByIdAndDelete(id);
            return { message: "Booking Deleted Successfully" };
        }
        catch (error) {
            const err = error;
            this.logger.error(err);
            return {
                message: `delete Booking api issue : ${err.message}`,
                error: err,
            };
        }
    }
    async updateBooking(id, dto, filePath) {
        try {
            const updatePayload = {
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
                        paidAt: dto.paymentStatus === "paid"
                            ? dto.paidAt
                                ? new Date(dto.paidAt)
                                : new Date()
                            : null,
                    }
                    : {}),
            };
            const updatedBooking = await this.bookingModel.findByIdAndUpdate(id, updatePayload, { new: true });
            if (updatedBooking) {
                return { message: "Booking updated successfully", updatedBooking };
            }
            return { message: "Booking Not updated successfully" };
        }
        catch (error) {
            this.logger.error("Error updating Booking:", error);
            return { message: "Booking Not updated successfully" };
        }
    }
    async markBookingAsPaid(dto) {
        const bookingId = dto.bookingId?.trim();
        const sessionId = dto.sessionId?.trim();
        if (!bookingId && !sessionId) {
            throw new common_1.BadRequestException({
                message: "bookingId or sessionId is required to confirm payment",
            });
        }
        const filter = bookingId && (0, mongoose_2.isValidObjectId)(bookingId)
            ? { _id: bookingId }
            : { stripeSessionId: sessionId };
        const now = new Date();
        const updatedBooking = await this.bookingModel.findOneAndUpdate(filter, {
            $set: {
                paymentStatus: "paid",
                paidAt: now,
                initialAmountToPayStatus: "Paid",
                lastPaymentStatus: "Completed",
                lastPaymentDate: now,
                ...(sessionId ? { stripeSessionId: sessionId } : {}),
            },
        }, { new: true });
        if (!updatedBooking) {
            throw new common_1.NotFoundException({
                message: "Booking not found for payment confirmation",
            });
        }
        return {
            message: "Booking payment confirmed successfully",
            updatedBooking,
        };
    }
    async getSingleBooking(id) {
        try {
            const bookingDoc = await this.bookingModel.findById(id);
            return {
                message: "Single Booking Fetched Successfully",
                Booking: bookingDoc,
            };
        }
        catch (error) {
            const err = error;
            this.logger.error(err);
            throw new common_1.InternalServerErrorException({
                message: `get single Booking api issue : ${err.message}`,
                error: err,
            });
        }
    }
    async listAllBookingsByTenantId(tenantId) {
        try {
            const Bookings = await this.bookingModel
                .find({ tenantId })
                .limit(12)
                .sort({ createdAt: -1 });
            if (Bookings.length === 0) {
                throw new common_1.HttpException({
                    message: "No bookings found for this tenant",
                    total: 0,
                    Bookings: [],
                }, common_1.HttpStatus.NOT_FOUND);
            }
            return {
                message: "All Bookings fetched successfully",
                total: Bookings.length,
                Bookings,
            };
        }
        catch (error) {
            if (error instanceof common_1.HttpException) {
                throw error;
            }
            const err = error;
            this.logger.error(err);
            throw new common_1.HttpException({
                message: `get all Bookings api issue : ${err.message}`,
                error: err,
            }, common_1.HttpStatus.UNAUTHORIZED);
        }
    }
    async listAllBookingsByOwnerId(ownerId) {
        try {
            if (!ownerId) {
                throw new common_1.HttpException({ message: "ownerId is required to fetch houses by owner" }, common_1.HttpStatus.UNAUTHORIZED);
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
            throw new common_1.HttpException({
                message: "get houses by owner api issue. Database Empty for this ownerId and booked: true",
            }, common_1.HttpStatus.UNAUTHORIZED);
        }
        catch (error) {
            if (error instanceof common_1.HttpException) {
                throw error;
            }
            const err = error;
            this.logger.error("Error fetching houses by owner:", err);
            throw new common_1.HttpException({
                message: `get houses by owner api issue : ${err.message}`,
                error: err,
            }, common_1.HttpStatus.UNAUTHORIZED);
        }
    }
    async updateBookingHouseChecked(id, dto) {
        const monthlyPrice = Number(dto.RentPrice ?? 0);
        const today = new Date();
        const currentDay = today.getDate();
        const currentYear = today.getFullYear();
        const currentMonth = today.getMonth();
        const totalDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        const dailyRate = monthlyPrice / totalDaysInMonth;
        const daysLeftInMonth = totalDaysInMonth - currentDay + 1;
        const initialAmountToPay = parseFloat((dailyRate * daysLeftInMonth).toFixed(2));
        try {
            const updatedHousebookedownerChecked = await this.bookingModel.findByIdAndUpdate(id, {
                ownerChecked: dto.ownerChecked,
                approvalStatus: dto.approvalStatus,
                leftdays: daysLeftInMonth,
                initialAmountToPay,
                initialAmountToPayStatus: "Not Paid",
                contract: true,
            }, { new: true });
            if (updatedHousebookedownerChecked) {
                return {
                    message: "Booking updated successfully",
                    updatedHousebookedownerChecked,
                };
            }
            throw new common_1.HttpException({ message: "Booking Not updated successfully" }, common_1.HttpStatus.UNAUTHORIZED);
        }
        catch (error) {
            if (error instanceof common_1.HttpException) {
                throw error;
            }
            this.logger.error("Error updating House:", error);
            throw new common_1.HttpException({ message: "Booking Not updated successfully" }, common_1.HttpStatus.UNAUTHORIZED);
        }
    }
    async createMaintenanceRequest(id, dto) {
        try {
            const maintenaceRequestUpdated = await this.bookingModel.findByIdAndUpdate(id, {
                maintenaceRequest: dto.maintenaceRequest,
            }, { new: true });
            if (maintenaceRequestUpdated) {
                return {
                    message: "Booking updated successfully",
                    maintenaceRequestUpdated,
                };
            }
            throw new common_1.HttpException({ message: "Booking Not updated successfully" }, common_1.HttpStatus.UNAUTHORIZED);
        }
        catch (error) {
            if (error instanceof common_1.HttpException) {
                throw error;
            }
            this.logger.error("Error updating House:", error);
            throw new common_1.HttpException({ message: "Booking Not updated successfully" }, common_1.HttpStatus.UNAUTHORIZED);
        }
    }
    async updateMaintenanceRequest(id, dto) {
        try {
            const maintenaceRequestUpdated = await this.bookingModel.findByIdAndUpdate(id, {
                maintenaceRequest: dto.maintenaceRequest,
                maintenaceRequestStatus: dto.maintenaceRequestStatus,
            }, { new: true });
            if (maintenaceRequestUpdated) {
                return {
                    message: "Booking updated successfully",
                    maintenaceRequestUpdated,
                };
            }
            throw new common_1.HttpException({ message: "Booking Not updated successfully" }, common_1.HttpStatus.UNAUTHORIZED);
        }
        catch (error) {
            if (error instanceof common_1.HttpException) {
                throw error;
            }
            this.logger.error("Error updating Booking:", error);
            throw new common_1.HttpException({ message: "Booking Not updated successfully" }, common_1.HttpStatus.UNAUTHORIZED);
        }
    }
};
exports.BookingsService = BookingsService;
exports.BookingsService = BookingsService = BookingsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(booking_details_schema_1.BookingDetails.name)),
    __metadata("design:paramtypes", [mongoose_2.Model])
], BookingsService);
