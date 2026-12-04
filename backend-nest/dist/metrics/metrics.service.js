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
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetricsService = void 0;
// src/metrics/metrics.service.ts
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const booking_details_schema_1 = require("../schemas/booking-details.schema");
const house_schema_1 = require("../schemas/house.schema");
const user_schema_1 = require("../schemas/user.schema");
const ACTIVE_OR_TRACKED_STATUSES = [
    "Pending",
    "In Progress",
    "Completed",
    "Rejected",
];
let MetricsService = class MetricsService {
    userModel;
    bookingModel;
    houseModel;
    constructor(userModel, bookingModel, houseModel) {
        this.userModel = userModel;
        this.bookingModel = bookingModel;
        this.houseModel = houseModel;
    }
    resolveMaintenanceStatusFilter(status) {
        if (status && status !== "All") {
            return status;
        }
        return { $in: ACTIVE_OR_TRACKED_STATUSES };
    }
    async getDashboardStats() {
        try {
            const userCounts = await this.userModel.aggregate([
                {
                    $group: {
                        _id: "$role",
                        count: { $sum: 1 },
                    },
                },
            ]);
            const stats = {
                tenants: 0,
                admins: 0,
                owners: 0,
                activeContracts: 0,
                incomingFunds: 0,
                maintenanceRequests: 0,
                activeUsersCount: 0,
            };
            stats.activeUsersCount = await this.userModel.countDocuments({
                role: { $in: ["Admin", "Owner", "Tenant"] },
            });
            userCounts.forEach((item) => {
                if (item._id === "Tenant")
                    stats.tenants = item.count;
                if (item._id === "Admin")
                    stats.admins = item.count;
                if (item._id === "Owner")
                    stats.owners = item.count;
            });
            stats.activeContracts = await this.bookingModel.countDocuments({
                contract: true,
            });
            const fundsResult = await this.bookingModel.aggregate([
                {
                    $match: {
                        $or: [
                            { initialAmountToPayStatus: "Paid" },
                            { lastPaymentStatus: "Completed" },
                        ],
                    },
                },
                {
                    $group: {
                        _id: null,
                        totalFunds: { $sum: "$RentPrice" },
                    },
                },
            ]);
            stats.incomingFunds =
                fundsResult.length > 0 ? fundsResult[0].totalFunds : 0;
            stats.maintenanceRequests = await this.bookingModel.countDocuments({
                maintenaceRequestStatus: { $in: ["Pending", "In Progress"] },
            });
            return { success: true, data: stats };
        }
        catch (error) {
            const message = error instanceof Error ? error.message : "Error fetching dashboard data";
            throw new common_1.InternalServerErrorException({
                success: false,
                message: "Error fetching dashboard data",
                error: message,
            });
        }
    }
    async getLatestCreatedHouses(query) {
        const limit = query.limit ?? 12;
        try {
            const latestHouses = await this.houseModel
                .find({})
                .sort({ createdAt: -1 })
                .limit(limit)
                .lean();
            return {
                success: true,
                data: latestHouses,
            };
        }
        catch (error) {
            const message = error instanceof Error
                ? error.message
                : "Error fetching latest created houses";
            throw new common_1.InternalServerErrorException({
                success: false,
                message: "Error fetching latest created houses",
                error: message,
            });
        }
    }
    async getLatestBookedHouses(query) {
        const limit = query.limit ?? 12;
        try {
            const latestBookings = await this.bookingModel
                .find({})
                .sort({ bookedAt: -1 })
                .limit(limit)
                .lean();
            return {
                success: true,
                data: latestBookings,
            };
        }
        catch (error) {
            const message = error instanceof Error
                ? error.message
                : "Error fetching latest booked houses";
            throw new common_1.InternalServerErrorException({
                success: false,
                message: "Error fetching latest booked houses",
                error: message,
            });
        }
    }
    async getLatestMaintenanceRequests(query) {
        const limit = query.limit ?? 12;
        const statusFilter = this.resolveMaintenanceStatusFilter(query.status);
        try {
            const latestRequests = await this.bookingModel
                .find({ maintenaceRequestStatus: statusFilter })
                .sort({ updatedAt: -1 })
                .limit(limit)
                .lean();
            return {
                success: true,
                data: latestRequests,
            };
        }
        catch (error) {
            const message = error instanceof Error
                ? error.message
                : "Error fetching maintenance requests";
            throw new common_1.InternalServerErrorException({
                success: false,
                message: "Error fetching maintenance requests",
                error: message,
            });
        }
    }
    async getAllMaintenanceRequests(query) {
        const statusFilter = this.resolveMaintenanceStatusFilter(query.status);
        try {
            let dbQuery = this.bookingModel
                .find({ maintenaceRequestStatus: statusFilter })
                .sort({ updatedAt: -1 })
                .lean();
            if (query.limit !== undefined) {
                dbQuery = dbQuery.limit(query.limit);
            }
            const latestRequests = await dbQuery;
            return {
                success: true,
                data: latestRequests,
            };
        }
        catch (error) {
            const message = error instanceof Error
                ? error.message
                : "Error fetching maintenance requests";
            throw new common_1.InternalServerErrorException({
                success: false,
                message: "Error fetching maintenance requests",
                error: message,
            });
        }
    }
};
exports.MetricsService = MetricsService;
exports.MetricsService = MetricsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(1, (0, mongoose_1.InjectModel)(booking_details_schema_1.BookingDetails.name)),
    __param(2, (0, mongoose_1.InjectModel)(house_schema_1.House.name)),
    __metadata("design:paramtypes", [mongoose_2.Model, mongoose_2.Model, mongoose_2.Model])
], MetricsService);
