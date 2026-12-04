// src/metrics/metrics.service.ts
import { Injectable, InternalServerErrorException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import {
  BookingDetails,
  BookingDetailsDocument,
} from "../schemas/booking-details.schema";
import { House, HouseDocument } from "../schemas/house.schema";
import { User, UserDocument } from "../schemas/user.schema";
import { ListQueryDto, MaintenanceQueryDto } from "./metrics.dto";

type MaintenanceStatus = "Pending" | "In Progress" | "Completed" | "Rejected";

const ACTIVE_OR_TRACKED_STATUSES: MaintenanceStatus[] = [
  "Pending",
  "In Progress",
  "Completed",
  "Rejected",
];

interface UserCountAggregation {
  _id: string;
  count: number;
}

interface FundsAggregation {
  _id: null;
  totalFunds: number;
}

@Injectable()
export class MetricsService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(BookingDetails.name)
    private readonly bookingModel: Model<BookingDetailsDocument>,
    @InjectModel(House.name) private readonly houseModel: Model<HouseDocument>
  ) {}

  private resolveMaintenanceStatusFilter(
    status?: "Pending" | "In Progress" | "Completed" | "All"
  ) {
    if (status && status !== "All") {
      return status;
    }
    return { $in: ACTIVE_OR_TRACKED_STATUSES };
  }

  async getDashboardStats() {
    try {
      const userCounts = await this.userModel.aggregate<UserCountAggregation>([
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
        if (item._id === "Tenant") stats.tenants = item.count;
        if (item._id === "Admin") stats.admins = item.count;
        if (item._id === "Owner") stats.owners = item.count;
      });

      stats.activeContracts = await this.bookingModel.countDocuments({
        contract: true,
      });

      const fundsResult = await this.bookingModel.aggregate<FundsAggregation>([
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
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Error fetching dashboard data";
      throw new InternalServerErrorException({
        success: false,
        message: "Error fetching dashboard data",
        error: message,
      });
    }
  }

  async getLatestCreatedHouses(query: ListQueryDto) {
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
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Error fetching latest created houses";
      throw new InternalServerErrorException({
        success: false,
        message: "Error fetching latest created houses",
        error: message,
      });
    }
  }

  async getLatestBookedHouses(query: ListQueryDto) {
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
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Error fetching latest booked houses";
      throw new InternalServerErrorException({
        success: false,
        message: "Error fetching latest booked houses",
        error: message,
      });
    }
  }

  async getLatestMaintenanceRequests(query: MaintenanceQueryDto) {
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
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Error fetching maintenance requests";
      throw new InternalServerErrorException({
        success: false,
        message: "Error fetching maintenance requests",
        error: message,
      });
    }
  }

  async getAllMaintenanceRequests(query: MaintenanceQueryDto) {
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
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Error fetching maintenance requests";
      throw new InternalServerErrorException({
        success: false,
        message: "Error fetching maintenance requests",
        error: message,
      });
    }
  }
}